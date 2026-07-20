import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function generatePdfFromRef(printRef, filename){
  const root = printRef.current;
  if (!root) return;

  const el = root.querySelector?.("#printArea") || root;

  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
  });

  const pdf = new jsPDF("p", "mm", "a4");
  const pageW = 210;
  const pageH = 297;

  const imgW = pageW;
  const imgH = (canvas.height * imgW) / canvas.width;

  // 1 página
  if (imgH <= pageH){
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, imgW, imgH);
    pdf.save(filename);
    return;
  }

  // multi-página
  const pxPerMm = canvas.width / pageW;
  const pagePxH = Math.floor(pageH * pxPerMm);

  let y = 0;
  let page = 0;

  while (y < canvas.height){
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = Math.min(pagePxH, canvas.height - y);

    const ctx = slice.getContext("2d");
    ctx.drawImage(canvas, 0, y, canvas.width, slice.height, 0, 0, canvas.width, slice.height);

    const sliceData = slice.toDataURL("image/png");

    if (page > 0) pdf.addPage();
    const sliceH_mm = (slice.height * imgW) / slice.width;
    pdf.addImage(sliceData, "PNG", 0, 0, imgW, sliceH_mm);

    y += slice.height;
    page++;
  }

  pdf.save(filename);
}
