import { readFileSync } from 'node:fs';
import { inspectImageHeader } from '../../src/features/scanner/services/image-header';
test('reads geometry from an actual bundled PNG without decoding its pixels',()=>{const bytes=readFileSync('assets/cards/base1-4.png').subarray(0,256*1024);expect(inspectImageHeader(bytes)).toEqual({width:600,height:825,mimeType:'image/png'});});
test('skips JPEG APP metadata and supports progressive SOF geometry',()=>{const bytes=new Uint8Array([255,216,255,225,0,6,69,120,105,102,255,194,0,17,8,0,100,0,200,3,1,17,0,2,17,0,3,17,0]);expect(inspectImageHeader(bytes)).toEqual({width:200,height:100,mimeType:'image/jpeg'});});
test('rejects truncated and invalid segment lengths without a decoder or unbounded loop',()=>{for(const bytes of [[255,216,255,225,0,0],[255,216,255,218,0,2],[137,80,78,71,13,10,26,10]])expect(()=>inspectImageHeader(new Uint8Array(bytes))).toThrow();});
test('rejects a compressed PNG with extreme declared geometry before decoding',()=>{const bytes=readFileSync('assets/cards/base1-4.png').subarray(0,24);bytes.writeUInt32BE(100000,16);bytes.writeUInt32BE(100000,20);expect(()=>inspectImageHeader(bytes)).toThrow('resolução');});
