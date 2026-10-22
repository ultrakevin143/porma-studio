import { jsPDF } from 'jspdf';

// All lengths are millimetres; the same compact target fits even 4 x 6 paper.
export function createCalibrationPdf(paper) {
  const pdf = new jsPDF({ unit:'mm', format:[paper.width,paper.height], orientation:'portrait', compress:true });
  pdf.setProperties({ title:'Porma Studio - Print size check', subject:'Print at Actual size / 100%. Measure the 50 mm rulers and 1 x 1 / 2 x 2 inch squares.' });
  pdf.viewerPreferences({ PrintScaling:'None' });
  pdf.setTextColor(20); pdf.setDrawColor(20);
  pdf.setFont('helvetica','bold'); pdf.setFontSize(16);
  pdf.text('Print size check',12,16);
  pdf.setFont('helvetica','normal'); pdf.setFontSize(8.5);
  const paperName = paper.name.replaceAll('×','x');
  pdf.text(`${paperName} | ${paper.width} x ${paper.height} mm`,12,23);
  pdf.text('Print at Actual size / 100%.',12,32);
  pdf.text('Match the paper size. Turn off Fit to page.',12,37);
  pdf.text('Measure both rulers between the end ticks.',12,42);

  pdf.setLineWidth(.2); pdf.setFontSize(7);
  pdf.line(24,57,74,57);
  pdf.line(12,80,12,130);
  for(let mm=0;mm<=50;mm++) {
    const tick = mm%10===0 ? 4 : mm%5===0 ? 2.5 : 1.2;
    pdf.line(24+mm,57,24+mm,57+tick);
    pdf.line(12,80+mm,12+tick,80+mm);
    if(mm%10===0) {
      pdf.text(String(mm),24+mm,54,{align:'center'});
      pdf.text(String(mm),10,81+mm,{align:'right'});
    }
  }
  pdf.text('50 mm horizontal',49,67,{align:'center'});
  pdf.text('mm',12,76,{align:'center'});

  pdf.setLineWidth(.15);
  pdf.rect(24,80,50.8,50.8);
  pdf.rect(36.7,92.7,25.4,25.4);
  pdf.setFont('helvetica','bold'); pdf.setFontSize(9);
  pdf.text('1 x 1 in',49.4,104,{align:'center'});
  pdf.setFont('helvetica','normal'); pdf.setFontSize(7);
  pdf.text('25.4 x 25.4 mm',49.4,109,{align:'center'});
  pdf.setFontSize(8);
  pdf.text('2 x 2 in / 50.8 x 50.8 mm',49.4,137,{align:'center'});
  pdf.setFontSize(7); pdf.setTextColor(65);
  pdf.text('If sizes differ, check printer scaling and reprint.',12,paper.height-7);
  return pdf;
}
