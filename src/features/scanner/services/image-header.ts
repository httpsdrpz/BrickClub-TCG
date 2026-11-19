/** Bounded metadata inspection only; the platform decoder still validates the actual image. */
export const MAX_SCANNER_PIXELS=24*1000*1000;
export function validateImageDimensions(width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw new Error('Não foi possível ler a fotografia. Tire outra foto.');
 if(width>10000||height>10000||width*height>MAX_SCANNER_PIXELS)throw new Error('A imagem excede o limite de resolução. Use uma foto menor ou identifique manualmente.');
}
export function inspectImageHeader(bytes:Uint8Array):{width:number;height:number;mimeType:'image/png'|'image/jpeg'} {
 const png=[137,80,78,71,13,10,26,10].every((byte,index)=>bytes[index]===byte);
 if(png){
  if(bytes.length<24||!([0,0,0,13,73,72,68,82].every((byte,index)=>bytes[index+8]===byte)))throw new Error('Cabeçalho PNG inválido.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);const width=view.getUint32(16);const height=view.getUint32(20);validateImageDimensions(width,height);return {width,height,mimeType:'image/png'};
 }
 if(bytes[0]===255&&bytes[1]===216){
  let offset=2;
  while(offset+3<bytes.length){
   if(bytes[offset++]!==255)break;
   while(bytes[offset]===255)offset++;
   const marker=bytes[offset++];if(marker===undefined||marker===217||marker===218)break;
   if(marker===1||marker===216||(marker>=208&&marker<=215))continue;
   if(offset+1>=bytes.length)break;
   const length=bytes[offset]!*256+bytes[offset+1]!;
   if(length<2||offset+length>bytes.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
    if(length<8)break;const height=bytes[offset+3]!*256+bytes[offset+4]!;const width=bytes[offset+5]!*256+bytes[offset+6]!;
    validateImageDimensions(width,height);return {width,height,mimeType:'image/jpeg'};
   }
   offset+=length;
  }
 }
 throw new Error('Use uma fotografia JPEG ou PNG com cabeçalho válido.');
}
