import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  exportToExcel(data: object[], fileName: string): void {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    const workbook: XLSX.WorkBook = {
      Sheets: { Data: worksheet },
      SheetNames: ['Data'],
    };

    const excelBuffer: unknown = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });

    const blob = new Blob([excelBuffer as BlobPart], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    saveAs(blob, `${fileName}.xlsx`);
  }

  exportToPdf(data: object[], fileName: string, title: string): void {
    const doc = new jsPDF('l', 'mm', 'a4'); // landscape

    doc.setFontSize(14);
    doc.text(title, 14, 15);

    autoTable(doc, {
      startY: 22,
      head: [Object.keys(data[0])],
      body: data.map((row) => Object.values(row)),
      styles: {
        fontSize: 8,
        cellPadding: 2,
      },
      headStyles: {
        fillColor: [34, 197, 94], // emerald-500
      },
    });

    doc.save(`${fileName}.pdf`);
  }

  exportToCsv(data: object[], fileName: string): void {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(worksheet);

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    saveAs(blob, `${fileName}.csv`);
  }
}
