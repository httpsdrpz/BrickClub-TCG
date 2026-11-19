import { Image } from 'react-native';
import { cleanupAbandonedPhotos, discardCameraPhoto, prepareCardImage, trackCameraPhoto } from '../../src/features/scanner/services/image-preparation';

const mockFiles = new Map<string, { size: number; header?: number[] }>();
const mockDeleted: string[] = [];
let mockClosed=0;
jest.mock('expo-crypto', () => ({ randomUUID: () => jest.requireActual('node:crypto').randomUUID() }));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: (string | {uri:string})[]) { this.uri=parts.map(part=>(typeof part==='string'?part:part.uri).replace(/\/$/,'')).join('/'); }
    get exists() { return mockFiles.has(this.uri); }
    get size() { return mockFiles.get(this.uri)?.size ?? 0; }
    get type() { return 'image/jpeg'; }
    open() { return { readBytes: async () => new Uint8Array(mockFiles.get(this.uri)?.header ?? [255,216,255,192,0,17,8,6,64,4,176,3,1,17,0,2,17,0,3,17,0]), close: () => { mockClosed++; } }; }
    delete() { mockDeleted.push(this.uri); mockFiles.delete(this.uri); }
    moveSync(target: File) { const value=mockFiles.get(this.uri);if(!value)throw new Error('missing');mockFiles.set(target.uri,value);mockFiles.delete(this.uri);this.uri=target.uri; }
  }
  return { FileMode: {ReadOnly: 'r'}, Directory: class {
    uri:string;
    constructor(...parts:(string|{uri:string})[]){this.uri=parts.map(part=>(typeof part==='string'?part:part.uri).replace(/\/$/,'')).join('/');}
    create() {}
    get exists(){return [...mockFiles.keys()].some(uri=>uri.startsWith(this.uri+'/'));}
    list(){return [...mockFiles.keys()].filter(uri=>uri.startsWith(this.uri+'/')).map(uri=>new File(uri));}
  },
  Paths: { cache: { uri: 'file:///cache/' } },
  File,
}; });
afterEach(() => { jest.restoreAllMocks(); mockFiles.clear(); mockDeleted.length = 0; mockClosed=0; });

test('prepares a valid local image without altering or asserting its contents', async () => {
  mockFiles.set('file:///cache/camera.jpg', { size: 1200 });
  jest.spyOn(Image, 'getSize').mockImplementation(() => Promise.resolve({ width: 1200, height: 1600 }));
  const image = await prepareCardImage('file:///cache/camera.jpg');
  expect(image).toEqual({ uri: 'file:///cache/camera.jpg', sizeBytes: 1200, width: 1200, height: 1600, mimeType: 'image/jpeg', temporary: true, cropped: false });
  expect(mockDeleted).toEqual([]);
});

test.each(['https://example.test/photo.jpg', 'file:///documents/private.jpg', 'file:///cache/%2e%2e/documents/private.jpg', 'file:///cache/one%2f..%2f..%2fprivate.jpg'])('rejects remote or out-of-scope images: %s', async uri => {
  await expect(prepareCardImage(uri)).rejects.toThrow();
  expect(await discardCameraPhoto(uri)).toBe(false);
  expect(mockDeleted).toEqual([]);
});

test('cleanup deletes only the exact registered camera output', async () => {
  mockFiles.set('file:///cache/ours.jpg', { size: 10 });
  mockFiles.set('file:///cache/unrelated.jpg', { size: 10 });
  expect(await discardCameraPhoto('file:///cache/unrelated.jpg')).toBe(false);
  const tracked = trackCameraPhoto('file:///cache/ours.jpg');
  expect(tracked).toContain('/brick-scanner-v1/');
  expect(await discardCameraPhoto(tracked)).toBe(true);
  expect(mockDeleted).toEqual([tracked]);
  expect(mockFiles.has('file:///cache/unrelated.jpg')).toBe(true);
});

test('missing and oversized files are rejected before decoding', async () => {
  const read = jest.spyOn(Image, 'getSize');
  await expect(prepareCardImage('file:///cache/missing.jpg')).rejects.toThrow();
  mockFiles.set('file:///cache/large.jpg', { size: 21 * 1024 * 1024 });
  await expect(prepareCardImage('file:///cache/large.jpg')).rejects.toThrow();
  expect(read).not.toHaveBeenCalled();
});

test('crash cleanup removes only stale scoped files and preserves live/unrelated images', async () => {
 const now=Date.now(); const old='file:///cache/brick-scanner-v1/'+(now-25*60*60*1000)+'-11111111-1111-1111-1111-111111111111.jpg';
 const recent='file:///cache/brick-scanner-v1/'+now+'-22222222-2222-2222-2222-222222222222.jpg';
 mockFiles.set(old,{size:12});mockFiles.set(recent,{size:12});mockFiles.set('file:///cache/unrelated.jpg',{size:12});
 mockFiles.set('file:///cache/active.jpg',{size:12});const active=trackCameraPhoto('file:///cache/active.jpg');
 await cleanupAbandonedPhotos(now+26*60*60*1000);expect(mockDeleted).toEqual([old,recent]);expect(mockFiles.has(active)).toBe(true);expect(mockFiles.has('file:///cache/unrelated.jpg')).toBe(true);
});

test('rejects disguised non-PNG/JPEG bytes before requesting image decoding',async()=>{mockFiles.set('file:///cache/pretend.png',{size:12,header:[71,73,70,56,57,97,0,0]});const decode=jest.spyOn(Image,'getSize');await expect(prepareCardImage('file:///cache/pretend.png')).rejects.toThrow('JPEG ou PNG');expect(decode).not.toHaveBeenCalled();expect(mockClosed).toBe(1);});
test('rejects dangerous pixel geometry despite a small compressed file and always closes the handle',async()=>{mockFiles.set('file:///cache/huge.jpg',{size:1000});jest.spyOn(Image,'getSize').mockImplementation(()=>Promise.resolve({width:50000,height:50000}));await expect(prepareCardImage('file:///cache/huge.jpg')).rejects.toThrow('resolução');expect(mockClosed).toBe(1);});
test('derives PNG MIME from bytes rather than trusting the filename or reported MIME',async()=>{mockFiles.set('file:///cache/content.jpg',{size:100,header:[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,100,0,0,0,100]});jest.spyOn(Image,'getSize').mockImplementation(()=>Promise.resolve({width:100,height:100}));expect((await prepareCardImage('file:///cache/content.jpg')).mimeType).toBe('image/png');expect(mockClosed).toBe(1);});

test('rejects huge JPEG metadata before invoking the native decoder',async()=>{mockFiles.set('file:///cache/bomb.jpg',{size:1000,header:[255,216,255,192,0,17,8,234,96,234,96,3,1,17,0,2,17,0,3,17,0]});const decode=jest.spyOn(Image,'getSize');await expect(prepareCardImage('file:///cache/bomb.jpg')).rejects.toThrow('resolução');expect(decode).not.toHaveBeenCalled();expect(mockClosed).toBe(1);});

test('accepts orientation-swapped dimensions but rejects inconsistent geometry',async()=>{mockFiles.set('file:///cache/orientation.jpg',{size:1200});const size=jest.spyOn(Image,'getSize').mockImplementation(()=>Promise.resolve({width:1600,height:1200}));expect((await prepareCardImage('file:///cache/orientation.jpg')).width).toBe(1600);size.mockImplementation(()=>Promise.resolve({width:1000,height:2000}));await expect(prepareCardImage('file:///cache/orientation.jpg')).rejects.toThrow('inconsistentes');});
