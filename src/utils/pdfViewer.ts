export const openBase64Pdf = (base64Data: string) => {
  try {
    const arr = base64Data.split(',');
    if (arr.length !== 2) return;
    
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
    
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    
    while(n--){
      u8arr[n] = bstr.charCodeAt(n);
    }
    
    const blob = new Blob([u8arr], {type: mime});
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  } catch (error) {
    console.error("Error opening file:", error);
  }
};

export const openBase64Image = openBase64Pdf;
