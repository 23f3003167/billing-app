"use client"

import { jsPDF } from "jspdf"
import { autoTable, UserOptions } from "jspdf-autotable"

interface InvoiceItem {
  id: string
  name: string
  description?: string
  hsn?: string
  quantity: number
  unit?: string
  rate: number
  discount: number
  tax: number
  amount: number
  taxAmount: number
  finalAmount: number
}

interface Customer {
  id: number
  name: string
  email?: string
  phone: string
  gst?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  customerType: "B2B" | "B2C"
}

interface GSTBreakdown {
  cgst: number
  sgst: number
  igst: number
  totalGst: number
}

interface DocumentData {
  documentNumber: string;          // AL/24-25/076
  type: "invoice" | "quotation";
  date: Date;                      // 04-02-2025
  dueDate: Date;                   // not visible here but you can keep
  poNumber?: string;               // AL/24-25/037
  poDate?: Date;                   // 01-02-2025
  deliveryDate?: Date;             // DELIVERY DATE
  deliveryType?: string;           // DELIVERY TYPE
  placeOfSupply?: string;          // 33-Tamil Nadu

  customer: Customer;              // already defined
  items: InvoiceItem[];            // already defined

  subtotal: number;                // 25,576.00
  discount: number;
  gstBreakdown: GSTBreakdown;      // can be derived but keep for compatibility
  grandTotal: number;              // 25,576.00
  received?: number;               // 0
  paymentMode?: string;            // Credit
  amountInWords: string;           // “Twenty Five Thousand…”
  bankDetails?: {
    bankName?: string;             // State Bank of India
    accountNo?: string;            // 36206640974
    ifsc?: string;                 // SBIN0016556
    accountName?: string;          // AL-L-TECH
  };
  terms?: string[];                // each bullet in “Terms and conditions”
}

interface CompanyInfo {
  name: string
  address: string
  phone: string
  email: string
  gst: string
  website?: string
  logoDataUrl?: string
  sealDataUrl?: string; 
}

export class GSTRulesEngine {
  static calculateGST(amount: number, customerState: string, companyState = "Maharashtra"): GSTBreakdown {
    const gstRate = 0.18 // 18% GST rate
    const totalGst = amount * gstRate

    if (customerState === companyState) {
      // Intra-state: CGST + SGST
      return {
        cgst: totalGst / 2,
        sgst: totalGst / 2,
        igst: 0,
        totalGst,
      }
    } else {
      // Inter-state: IGST
      return {
        cgst: 0,
        sgst: 0,
        igst: totalGst,
        totalGst,
      }
    }
  }

  static validateGSTNumber(gstNumber: string): boolean {
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
    return gstRegex.test(gstNumber)
  }

  static getStateFromGST(gstNumber: string): string {
    const stateCode = gstNumber.substring(0, 2)
    const stateCodes: { [key: string]: string } = {
      "01": "Jammu and Kashmir",
      "02": "Himachal Pradesh",
      "03": "Punjab",
      "04": "Chandigarh",
      "05": "Uttarakhand",
      "06": "Haryana",
      "07": "Delhi",
      "08": "Rajasthan",
      "09": "Uttar Pradesh",
      "10": "Bihar",
      "11": "Sikkim",
      "12": "Arunachal Pradesh",
      "13": "Nagaland",
      "14": "Manipur",
      "15": "Mizoram",
      "16": "Tripura",
      "17": "Meghalaya",
      "18": "Assam",
      "19": "West Bengal",
      "20": "Jharkhand",
      "21": "Odisha",
      "22": "Chhattisgarh",
      "23": "Madhya Pradesh",
      "24": "Gujarat",
      "25": "Daman and Diu",
      "26": "Dadra and Nagar Haveli",
      "27": "Maharashtra",
      "28": "Andhra Pradesh",
      "29": "Karnataka",
      "30": "Goa",
      "31": "Lakshadweep",
      "32": "Kerala",
      "33": "Tamil Nadu",
      "34": "Puducherry",
      "35": "Andaman and Nicobar Islands",
      "36": "Telangana",
      "37": "Andhra Pradesh",
    }
    return stateCodes[stateCode] || "Unknown"
  }
}

export class PDFGenerator {
    static generateDocumentNumber(prefix = "INV"): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `${prefix}-${timestamp.toString().slice(-6)}${random
      .toString()
      .padStart(3, "0")}`;
  }
  private doc: jsPDF
  private company: CompanyInfo
  private template: "professional"

  constructor(company?: CompanyInfo) {
    this.doc = new jsPDF({ unit: "mm", format: "a4" });
    this.template = "professional"
    this.company = company || {
      name: "FL Smartech Pvt Ltd",
      address: "No 19/35, V274, F1, Mount Road, Little Mount, Chennai - 600 015",
      phone: "+91 7092245301",
      email: "hello@flsmartech.com",
      gst: "",
      website: "www.flsmartech.com",
      sealDataUrl: "data:image/jpeg;base64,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",
    }
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value).replace(/\u00A0/g, " "); // Removes NBSP
  }
 
  // Inside PDFGenerator

private pageMargin = { left: 15, right: 15, top: 15 };
private lineHeight = 6;

formatCurrencyPlain(value: number): string {
  // No ₹ to avoid glyph issues; numbers in Indian format
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value).replace(/\u00A0/g, " ");
}

generateDocument(documentData: DocumentData, output: "download" | "blob" = "download"): void | Blob {
  this.doc = new jsPDF({ unit: "mm", format: "a4" });

  this.generateProfessionalTemplate(documentData);

  if (output === "download") {
    this.doc.save(`${documentData.type}-${documentData.documentNumber}.pdf`);
  } else {
    return this.doc.output("blob");
  }
}

private generateProfessionalTemplate(documentData: DocumentData): void {
  let y = this.pageMargin.top;

  y = this.addALStyleHeader(documentData, y);
  y = this.addALStyleMeta(documentData, y + 4);
  y = this.addALStyleBillTo(documentData, y + 4);
  y = this.addALStyleItemsTable(documentData.items, y + 4);
  y = this.addALStyleTotalsBox(documentData, y + 4);
  y = this.addALStyleTaxSummary(documentData, y + 4);
  this.addALStyleFooter(documentData, y + 4);
}

/* 1) Header: AL‑L‑TECH block + “Tax Invoice” centered top */

private addALStyleHeader(documentData: DocumentData, startY: number): number {
  const { left, right } = this.pageMargin;
  const pageWidth = this.doc.internal.pageSize.getWidth();

  // Centered “Tax Invoice”
  this.doc.setFont("helvetica", "bold");
  this.doc.setFontSize(14);
  this.doc.text("Tax Invoice", pageWidth / 2, startY, { align: "center" });

  let y = startY + this.lineHeight;

  // Company block
  this.doc.setFontSize(12);
  this.doc.text(this.company.name, left, y);
  y += this.lineHeight;

  this.doc.setFont("helvetica", "normal");
  this.doc.setFontSize(9);

  const addressLines = this.doc.splitTextToSize(this.company.address, 80);
  addressLines.forEach((line: string) => {
    this.doc.text(line, left, y);
    y += 4;
  });

  // City / PIN on own line if needed
  // You can keep address as one string, already in company.address

  this.doc.text(`Phone no.: ${this.company.phone}`, left, y);
  y += 4;
  this.doc.text(`Email: ${this.company.email}`, left, y);
  y += 4;

  if (this.company.gst) {
    this.doc.text(`GSTIN: ${this.company.gst}`, left, y);
    y += 4;
  }
  // Hard-coded or from company.stateCode
  this.doc.text(`State: ${documentData.placeOfSupply || "33-Tamil Nadu"}`, left, y);
  y += 4;

  // Thin separator line under header section
  this.doc.setDrawColor(0);
  this.doc.setLineWidth(0.2);
  this.doc.line(left, y + 1, pageWidth - right, y + 1);

  return y + 3;
}

/* 2) Meta block: DELIVERY DATE/TYPE, Invoice No, Date, Place of Supply, PO date/number */

private addALStyleMeta(documentData: DocumentData, startY: number): number {
  const { left, right } = this.pageMargin;
  const pageWidth = this.doc.internal.pageSize.getWidth();
  const colWidth = (pageWidth - left - right) / 3;

  this.doc.setFont("helvetica", "bold");
  this.doc.setFontSize(9);

  const deliveryDate = documentData.deliveryDate
    ? documentData.deliveryDate.toLocaleDateString("en-IN")
    : "";
  const deliveryType = documentData.deliveryType || "";

  const invoiceDate = documentData.date.toLocaleDateString("en-IN");
  const poDate = documentData.poDate ? documentData.poDate.toLocaleDateString("en-IN") : "";
  const placeOfSupply =
    documentData.placeOfSupply ||
    documentData.customer.state ||
    (documentData.customer.gst ? GSTRulesEngine.getStateFromGST(documentData.customer.gst) : "");

  let y = startY;

  // Row 1: DELIVERY DATE / DELIVERY TYPE
  this.doc.text("DELIVERY DATE:", left, y);
  this.doc.text(deliveryDate, left + 35, y);
  this.doc.text("DELIVERY TYPE", left + colWidth, y);

  if (deliveryType) {
    this.doc.text(deliveryType, left + colWidth + 30, y);
  }
  y += this.lineHeight;

  // Row 2‑4: Invoice No, Date, Place, PO date, PO number (like sample)
  this.doc.text("Invoice No.", left, y);
  this.doc.text(documentData.documentNumber, left + 25, y);

  this.doc.text("Date", left + colWidth, y);
  this.doc.text(invoiceDate, left + colWidth + 15, y);

  this.doc.text("Place of Supply", left + 2 * colWidth, y);
  this.doc.text(placeOfSupply, left + 2 * colWidth + 30, y);
  y += this.lineHeight;

  this.doc.text("PO date", left, y);
  if (poDate) this.doc.text(poDate, left + 25, y);

  this.doc.text("PO number", left + colWidth, y);
  if (documentData.poNumber) this.doc.text(documentData.poNumber, left + colWidth + 25, y);

  y += this.lineHeight;

  // Line under meta
  this.doc.setDrawColor(0);
  this.doc.line(left, y + 1, pageWidth - right, y + 1);

  return y + 3;
}

/* 3) Bill To block */

private addALStyleBillTo(documentData: DocumentData, startY: number): number {
  const { left, right } = this.pageMargin;
  const pageWidth = this.doc.internal.pageSize.getWidth();
  let y = startY;

  this.doc.setFont("helvetica", "bold");
  this.doc.setFontSize(10);
  this.doc.text("Bill To", left, y);
  y += this.lineHeight;

  this.doc.setFont("helvetica", "normal");
  this.doc.setFontSize(9);

  const c = documentData.customer;
  const lines: string[] = [];
  lines.push(c.name);
  if (c.address) lines.push(c.address);
  const stateLine =
    c.gst || c.state
      ? `GSTIN Number: ${c.gst ?? ""}\nState: ${c.state ?? ""}`
      : "";
  if (stateLine) {
    const split = stateLine.split("\n");
    lines.push(...split);
  }

  const maxWidth = pageWidth - left - right;
  lines.forEach((line: string) => {
    const wrapped = this.doc.splitTextToSize(line, maxWidth);
    wrapped.forEach((w: string) => {
      this.doc.text(w, left, y);
      y += 4;
    });
  });

  return y;
}

/* 4) Items table: columns & style matching sample */

private addALStyleItemsTable(items: InvoiceItem[], startY: number): number {
  const head = [
    ["#", "Description of Goods", "HSN/ SAC", "Quantity", "Unit", "Price/ unit", "GST", "Amount"],
  ];

  const body = items.map((item, index) => {
    const desc = item.description ? `${item.name}\n(${item.description})` : item.name;
    const gstVal = item.taxAmount || (item.finalAmount - item.amount);
    const gstText = `${this.formatCurrencyPlain(gstVal)} (${item.tax.toFixed(1)}%)`;

    return [
      (index + 1).toString(),
      desc,
      item.hsn || "",
      item.quantity.toString(),
      item.unit || "Nos",
      this.formatCurrencyPlain(item.rate),
      gstText,
      this.formatCurrencyPlain(item.finalAmount),
    ];
  });

  autoTable(this.doc, {
    startY,
    head,
    body,
    styles: {
      fontSize: 8,
      cellPadding: 2,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [230, 230, 230],
      textColor: 0,
      fontStyle: "bold",
      halign: "center",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 60 },
      2: { cellWidth: 20, halign: "center" },
      3: { cellWidth: 15, halign: "right" },
      4: { cellWidth: 15, halign: "center" },
      5: { cellWidth: 25, halign: "right" },
      6: { cellWidth: 28, halign: "right" },
      7: { cellWidth: 25, halign: "right" },
    },
    theme: "grid",
  } as UserOptions);

  const finalY = (this.doc as any).lastAutoTable.finalY || startY;
  return finalY;
}

/* 5) Totals & Amount in words block */

private addALStyleTotalsBox(documentData: DocumentData, startY: number): number {
  const { left, right } = this.pageMargin;
  const pageWidth = this.doc.internal.pageSize.getWidth();
  const boxWidth = 70;
  const x = pageWidth - right - boxWidth;
  let y = startY;

  this.doc.setFont("helvetica", "bold");
  this.doc.setFontSize(9);

  // Total line similar to sample: "Total 4  3,901.41  25,576.00"
  const itemCount = documentData.items.length;
  const totalTax = documentData.items.reduce((sum, it) => sum + (it.taxAmount || 0), 0);

  this.doc.text("Total", left, y);
  this.doc.text(itemCount.toString(), left + 15, y);
  this.doc.text(this.formatCurrencyPlain(totalTax), left + 40, y);
  this.doc.text(this.formatCurrencyPlain(documentData.grandTotal), left + 80, y);
  y += this.lineHeight;

  // Invoice Amount In Words
  this.doc.text("Invoice Amount In Words", left, y);
  y += this.lineHeight;
  this.doc.setFont("helvetica", "normal");
  const words = this.doc.splitTextToSize(documentData.amountInWords, pageWidth - left - right - 10);
  this.doc.text(words, left, y);
  y += words.length * 4 + 2;

  // Payment mode
  this.doc.setFont("helvetica", "bold");
  this.doc.text("Payment Mode", left, y);
  this.doc.setFont("helvetica", "normal");
  if (documentData.paymentMode) {
    this.doc.text(documentData.paymentMode, left + 30, y);
  }

  // Amounts box on right side
  const received = documentData.received ?? 0;
  const balance = documentData.grandTotal - received;

  let boxY = startY;
  this.doc.setFont("helvetica", "bold");
  this.doc.text("Amounts", x, boxY);
  boxY += this.lineHeight;

  const rows: { label: string; value: number }[] = [
    { label: "Sub Total", value: documentData.subtotal },
    { label: "Total", value: documentData.grandTotal },
    { label: "Received", value: received },
    { label: "Balance", value: balance },
  ];

  this.doc.setFont("helvetica", "normal");
  rows.forEach((row) => {
    this.doc.text(row.label, x, boxY);
    this.doc.text(this.formatCurrencyPlain(row.value), x + boxWidth, boxY, { align: "right" });
    boxY += this.lineHeight;
  });

  return Math.max(y, boxY);
}

/* 6) Tax summary HSN table */

private addALStyleTaxSummary(documentData: DocumentData, startY: number): number {
  const items = documentData.items;
  if (!items.length) return startY;

  const map = new Map<
    string,
    { taxable: number; cgstRate: number; sgstRate: number; cgstAmt: number; sgstAmt: number }
  >();

  items.forEach((item) => {
    const hsn = item.hsn || "-";
    const taxable = item.amount;
    const gstRate = item.tax;
    const half = gstRate / 2;
    const cgstAmt = taxable * (half / 100);
    const sgstAmt = taxable * (half / 100);

    if (!map.has(hsn)) {
      map.set(hsn, { taxable: 0, cgstRate: half, sgstRate: half, cgstAmt: 0, sgstAmt: 0 });
    }
    const row = map.get(hsn)!;
    row.taxable += taxable;
    row.cgstAmt += cgstAmt;
    row.sgstAmt += sgstAmt;
  });

  const head = [["HSN/ SAC", "Taxable amount", "CGST\nRate", "CGST\nAmount", "SGST\nRate", "SGST\nAmount", "Total Tax Amount"]];

  const body: any[] = [];
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;

  map.forEach((v, hsn) => {
    const totalTax = v.cgstAmt + v.sgstAmt;
    totalTaxable += v.taxable;
    totalCgst += v.cgstAmt;
    totalSgst += v.sgstAmt;

    body.push([
      hsn,
      this.formatCurrencyPlain(v.taxable),
      `${v.cgstRate.toFixed(1)}%`,
      this.formatCurrencyPlain(v.cgstAmt),
      `${v.sgstRate.toFixed(1)}%`,
      this.formatCurrencyPlain(v.sgstAmt),
      this.formatCurrencyPlain(totalTax),
    ]);
  });

  const totalTax = totalCgst + totalSgst;
  body.push([
    "Total",
    this.formatCurrencyPlain(totalTaxable),
    "",
    this.formatCurrencyPlain(totalCgst),
    "",
    this.formatCurrencyPlain(totalSgst),
    this.formatCurrencyPlain(totalTax),
  ]);

  autoTable(this.doc, {
    startY,
    head,
    body,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: "bold" },
    theme: "grid",
  } as UserOptions);

  const finalY = (this.doc as any).lastAutoTable.finalY || startY;
  return finalY;
}

/* 7) Bank, terms, signature */

private addALStyleFooter(documentData: DocumentData, startY: number): void {
  const { left, right } = this.pageMargin;
  const pageWidth = this.doc.internal.pageSize.getWidth();
  let y = startY + 2;

  this.doc.setFont("helvetica", "bold");
  this.doc.setFontSize(9);
  this.doc.text("Bank Details", left, y);
  y += this.lineHeight;

  this.doc.setFont("helvetica", "normal");
  if (documentData.bankDetails) {
    const b = documentData.bankDetails;
    if (b.bankName) this.doc.text(`Name: ${b.bankName}`, left, y), (y += 4);
    if (b.accountNo) this.doc.text(`Account No.: ${b.accountNo}`, left, y), (y += 4);
    if (b.ifsc) this.doc.text(`IFSC code: ${b.ifsc}`, left, y), (y += 4);
    if (b.accountName) this.doc.text(`Account Holder's Name: ${b.accountName}`, left, y), (y += 4);
  }

  y += 2;

  if (documentData.terms && documentData.terms.length) {
    this.doc.setFont("helvetica", "bold");
    this.doc.text("Terms and conditions", left, y);
    y += this.lineHeight;

    this.doc.setFont("helvetica", "normal");
    documentData.terms.forEach((t, idx) => {
      const txt = `${t}`;
      const wrapped = this.doc.splitTextToSize(txt, pageWidth - left - right - 70);
      this.doc.text(wrapped, left, y);
      y += wrapped.length * 4;
    });
  }

  // Signature on right
  const sigX = pageWidth - right - 50;
  let sigY = startY + 10;

  this.doc.setFont("helvetica", "bold");
  this.doc.text(`For: ${this.company.name}`, sigX, sigY);
  sigY += 5;

  // Seal image (if provided)
  if (this.company.sealDataUrl) {
    // width/height in mm; tweak to size/position it nicely
    const sealWidth = 25;
    const sealHeight = 25;
    this.doc.addImage(
      this.company.sealDataUrl,
      "PNG",           // or "JPEG" based on your data URL
      sigX,            // x
      sigY,            // y
      sealWidth,
      sealHeight
    );
    sigY += sealHeight + 3;
  } else {
    sigY += 20; // fallback spacing if no seal
  }


  this.doc.setFont("helvetica", "normal");
  this.doc.text("Authorized Signatory", sigX, sigY);
}
}