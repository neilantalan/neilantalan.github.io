"""Small, deterministic LZ stream for offline HTML. 16-bit distance, 7-bit length."""
import base64,struct
def pack(data):
    out=bytearray(struct.pack('<I',len(data)));seen={};i=start=0;n=len(data)
    while i<n:
        pattern=data[i:i+4];j=seen.get(pattern,-65536);seen[pattern]=i
        length=0
        if i-j<65536 and i+4<=n:
            length=4
            while length<130 and i+length<n and data[j+length]==data[i+length]:length+=1
        if length or i==start+128:
            if i>start:out.append(i-start-1);out.extend(data[start:i])
            start=i
        if length:
            out.extend(struct.pack('<BH',128+length-3,i-j))
            i+=length;start=i
        else:i+=1
    if i>start:out.append(i-start-1);out.extend(data[start:i])
    return base64.b64encode(out).decode()
