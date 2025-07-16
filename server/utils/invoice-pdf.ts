import PDFDocument from 'pdfkit';
import { EngagementInvoice } from '../../shared/schema';
import { format } from 'date-fns';

export interface InvoicePDFData extends EngagementInvoice {
  // Extended with any additional data needed for PDF generation
}

export function generateInvoicePDF(invoice: InvoicePDFData): Buffer {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks: Buffer[] = [];

  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('end', () => {
    // PDF generation complete
  });
  
  // Helper function to format currency
  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100); // Convert from cents
  };

  // Helper function to format address
  const formatAddress = (address: any) => {
    if (!address) return '';
    return [
      address.street,
      `${address.city}, ${address.state} ${address.zipCode}`,
      address.country
    ].filter(Boolean).join('\n');
  };

  // Header with company logo placeholder and title
  doc.fontSize(24).fillColor('#2563eb').text('INVOICE', 50, 50);
  doc.fontSize(10).fillColor('#666').text(`Invoice #${invoice.invoiceNumber}`, 50, 80);
  doc.text(`Date: ${format(new Date(invoice.issueDate), 'MMMM dd, yyyy')}`, 50, 95);
  doc.text(`Due Date: ${format(new Date(invoice.dueDate), 'MMMM dd, yyyy')}`, 50, 110);

  // Service Provider (A3cend) Details - Top Right
  doc.fontSize(14).fillColor('#000').text(invoice.providerName, 350, 50);
  doc.fontSize(10).fillColor('#666');
  if (invoice.providerAddress) {
    doc.text(formatAddress(invoice.providerAddress), 350, 70);
  }
  if (invoice.providerPhone) {
    doc.text(`Phone: ${invoice.providerPhone}`, 350, 130);
  }
  if (invoice.providerEmail) {
    doc.text(`Email: ${invoice.providerEmail}`, 350, 145);
  }
  if (invoice.providerWebsite) {
    doc.text(`Website: ${invoice.providerWebsite}`, 350, 160);
  }

  // Bill To Section
  doc.fontSize(12).fillColor('#000').text('Bill To:', 50, 180);
  doc.fontSize(14).text(invoice.businessName, 50, 200);
  doc.fontSize(10).fillColor('#666');
  
  if (invoice.businessAddress) {
    doc.text(formatAddress(invoice.businessAddress), 50, 220);
  }
  
  if (invoice.businessPhone) {
    doc.text(`Phone: ${invoice.businessPhone}`, 50, 280);
  }
  if (invoice.businessEmail) {
    doc.text(`Email: ${invoice.businessEmail}`, 50, 295);
  }
  if (invoice.businessWebsite) {
    doc.text(`Website: ${invoice.businessWebsite}`, 50, 310);
  }

  // Engagement Details Section
  doc.fontSize(12).fillColor('#000').text('Service Details:', 350, 180);
  doc.fontSize(10).fillColor('#666');
  doc.text(`Engagement: ${invoice.engagementTitle}`, 350, 200);
  doc.text(`Type: ${invoice.engagementType}`, 350, 215);
  if (invoice.serviceDescription) {
    doc.text(`Description: ${invoice.serviceDescription}`, 350, 230, { width: 200 });
  }
  if (invoice.periodStart && invoice.periodEnd) {
    doc.text(`Period: ${format(new Date(invoice.periodStart), 'MMM dd, yyyy')} - ${format(new Date(invoice.periodEnd), 'MMM dd, yyyy')}`, 350, 260);
  }

  // Line Items Table
  let yPosition = 350;
  doc.fontSize(12).fillColor('#000').text('Service Items:', 50, yPosition);
  yPosition += 25;

  // Table headers
  doc.fontSize(10).fillColor('#666');
  doc.text('Description', 50, yPosition);
  doc.text('Qty', 350, yPosition);
  doc.text('Rate', 400, yPosition);
  doc.text('Amount', 480, yPosition);
  
  // Table header line
  yPosition += 15;
  doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
  yPosition += 10;

  // Line items
  doc.fillColor('#000');
  if (invoice.lineItems && invoice.lineItems.length > 0) {
    invoice.lineItems.forEach((item) => {
      doc.text(item.description, 50, yPosition, { width: 280 });
      doc.text(item.quantity.toString(), 350, yPosition);
      doc.text(formatCurrency(item.rate, invoice.currency), 400, yPosition);
      doc.text(formatCurrency(item.amount, invoice.currency), 480, yPosition);
      yPosition += 20;
    });
  } else {
    // Default line item if none specified
    doc.text(invoice.description || 'Professional Development Services', 50, yPosition, { width: 280 });
    doc.text('1', 350, yPosition);
    doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 400, yPosition);
    doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 480, yPosition);
    yPosition += 20;
  }

  // Totals section
  yPosition += 20;
  doc.moveTo(350, yPosition).lineTo(550, yPosition).stroke();
  yPosition += 15;

  doc.fontSize(10).fillColor('#666');
  doc.text('Subtotal:', 400, yPosition);
  doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 480, yPosition);
  yPosition += 15;

  if (invoice.taxRate && invoice.taxRate > 0) {
    doc.text(`Tax (${invoice.taxRate}%):`, 400, yPosition);
    doc.text(formatCurrency(invoice.taxAmount || 0, invoice.currency), 480, yPosition);
    yPosition += 15;
  }

  // Total amount
  doc.fontSize(12).fillColor('#000');
  doc.text('Total:', 400, yPosition);
  doc.text(formatCurrency(invoice.totalAmount || invoice.amount, invoice.currency), 480, yPosition);
  yPosition += 30;

  // Payment Information
  if (invoice.paymentAccountNumber || invoice.paymentBankName) {
    doc.fontSize(12).fillColor('#000').text('Payment Information:', 50, yPosition);
    yPosition += 20;
    
    doc.fontSize(10).fillColor('#666');
    if (invoice.paymentAccountName) {
      doc.text(`Account Name: ${invoice.paymentAccountName}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentAccountNumber) {
      doc.text(`Account Number: ${invoice.paymentAccountNumber}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentBankName) {
      doc.text(`Bank Name: ${invoice.paymentBankName}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentBankCode) {
      doc.text(`Bank Code: ${invoice.paymentBankCode}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentInstructions) {
      doc.text(`Instructions: ${invoice.paymentInstructions}`, 50, yPosition, { width: 500 });
      yPosition += 30;
    }
  }

  // Tax Information
  if (invoice.gstNumber || invoice.taxNumber) {
    doc.fontSize(12).fillColor('#000').text('Tax Information:', 50, yPosition);
    yPosition += 20;
    
    doc.fontSize(10).fillColor('#666');
    if (invoice.gstNumber) {
      doc.text(`GST Number: ${invoice.gstNumber}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.taxNumber) {
      doc.text(`Tax Number: ${invoice.taxNumber}`, 50, yPosition);
      yPosition += 15;
    }
    yPosition += 15;
  }

  // Terms and Conditions
  if (invoice.termsAndConditions) {
    doc.fontSize(12).fillColor('#000').text('Terms and Conditions:', 50, yPosition);
    yPosition += 20;
    doc.fontSize(10).fillColor('#666').text(invoice.termsAndConditions, 50, yPosition, { width: 500 });
    yPosition += 30;
  }

  // Notes
  if (invoice.notes) {
    doc.fontSize(12).fillColor('#000').text('Notes:', 50, yPosition);
    yPosition += 20;
    doc.fontSize(10).fillColor('#666').text(invoice.notes, 50, yPosition, { width: 500 });
  }

  // Footer
  doc.fontSize(8).fillColor('#999').text('Thank you for your business!', 50, 750);
  doc.text(`Generated on ${format(new Date(), 'MMMM dd, yyyy')}`, 350, 750);

  doc.end();

  return Buffer.concat(chunks);
}

export async function generateInvoicePDFAsync(invoice: InvoicePDFData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Generate PDF content using the same logic as generateInvoicePDF
      generatePDFContent(doc, invoice);
      
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function generatePDFContent(doc: PDFKit.PDFDocument, invoice: InvoicePDFData) {
  // Helper function to format currency
  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount / 100); // Convert from cents
  };

  // Helper function to format address
  const formatAddress = (address: any) => {
    if (!address) return '';
    return [
      address.street,
      `${address.city}, ${address.state} ${address.zipCode}`,
      address.country
    ].filter(Boolean).join('\n');
  };

  // Header with company logo placeholder and title
  doc.fontSize(24).fillColor('#2563eb').text('INVOICE', 50, 50);
  doc.fontSize(10).fillColor('#666').text(`Invoice #${invoice.invoiceNumber}`, 50, 80);
  doc.text(`Date: ${format(new Date(invoice.issueDate), 'MMMM dd, yyyy')}`, 50, 95);
  doc.text(`Due Date: ${format(new Date(invoice.dueDate), 'MMMM dd, yyyy')}`, 50, 110);

  // Service Provider (A3cend) Details - Top Right
  doc.fontSize(14).fillColor('#000').text(invoice.providerName || 'A3cend Learning Management', 350, 50);
  doc.fontSize(10).fillColor('#666');
  if (invoice.providerAddress) {
    doc.text(formatAddress(invoice.providerAddress), 350, 70);
  }
  if (invoice.providerPhone) {
    doc.text(`Phone: ${invoice.providerPhone}`, 350, 130);
  }
  if (invoice.providerEmail) {
    doc.text(`Email: ${invoice.providerEmail}`, 350, 145);
  }
  if (invoice.providerWebsite) {
    doc.text(`Website: ${invoice.providerWebsite}`, 350, 160);
  }

  // Bill To Section
  doc.fontSize(12).fillColor('#000').text('Bill To:', 50, 180);
  doc.fontSize(14).text(invoice.businessName || 'Client', 50, 200);
  doc.fontSize(10).fillColor('#666');
  
  if (invoice.businessAddress) {
    doc.text(formatAddress(invoice.businessAddress), 50, 220);
  }
  
  if (invoice.businessPhone) {
    doc.text(`Phone: ${invoice.businessPhone}`, 50, 280);
  }
  if (invoice.businessEmail) {
    doc.text(`Email: ${invoice.businessEmail}`, 50, 295);
  }
  if (invoice.businessWebsite) {
    doc.text(`Website: ${invoice.businessWebsite}`, 50, 310);
  }

  // Engagement Details Section
  doc.fontSize(12).fillColor('#000').text('Service Details:', 350, 180);
  doc.fontSize(10).fillColor('#666');
  doc.text(`Engagement: ${invoice.engagementTitle || 'Professional Services'}`, 350, 200);
  doc.text(`Type: ${invoice.engagementType || 'Coaching'}`, 350, 215);
  if (invoice.serviceDescription) {
    doc.text(`Description: ${invoice.serviceDescription}`, 350, 230, { width: 200 });
  }
  if (invoice.periodStart && invoice.periodEnd) {
    doc.text(`Period: ${format(new Date(invoice.periodStart), 'MMM dd, yyyy')} - ${format(new Date(invoice.periodEnd), 'MMM dd, yyyy')}`, 350, 260);
  }

  // Line Items Table
  let yPosition = 350;
  doc.fontSize(12).fillColor('#000').text('Service Items:', 50, yPosition);
  yPosition += 25;

  // Table headers
  doc.fontSize(10).fillColor('#666');
  doc.text('Description', 50, yPosition);
  doc.text('Qty', 350, yPosition);
  doc.text('Rate', 400, yPosition);
  doc.text('Amount', 480, yPosition);
  
  // Table header line
  yPosition += 15;
  doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
  yPosition += 10;

  // Line items
  doc.fillColor('#000');
  if (invoice.lineItems && invoice.lineItems.length > 0) {
    invoice.lineItems.forEach((item) => {
      doc.text(item.description, 50, yPosition, { width: 280 });
      doc.text(item.quantity.toString(), 350, yPosition);
      doc.text(formatCurrency(item.rate * 100, invoice.currency), 400, yPosition);
      doc.text(formatCurrency(item.amount * 100, invoice.currency), 480, yPosition);
      yPosition += 20;
    });
  } else {
    // Default line item if none specified
    doc.text(invoice.description || 'Professional Development Services', 50, yPosition, { width: 280 });
    doc.text('1', 350, yPosition);
    doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 400, yPosition);
    doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 480, yPosition);
    yPosition += 20;
  }

  // Totals section
  yPosition += 20;
  doc.moveTo(350, yPosition).lineTo(550, yPosition).stroke();
  yPosition += 15;

  doc.fontSize(10).fillColor('#666');
  doc.text('Subtotal:', 400, yPosition);
  doc.text(formatCurrency(invoice.subtotalAmount || invoice.amount, invoice.currency), 480, yPosition);
  yPosition += 15;

  if (invoice.taxRate && invoice.taxRate > 0) {
    doc.text(`Tax (${invoice.taxRate}%):`, 400, yPosition);
    doc.text(formatCurrency(invoice.taxAmount || 0, invoice.currency), 480, yPosition);
    yPosition += 15;
  }

  // Total amount
  doc.fontSize(12).fillColor('#000');
  doc.text('Total:', 400, yPosition);
  doc.text(formatCurrency(invoice.totalAmount || invoice.amount, invoice.currency), 480, yPosition);
  yPosition += 30;

  // Payment Information
  if (invoice.paymentAccountNumber || invoice.paymentBankName) {
    doc.fontSize(12).fillColor('#000').text('Payment Information:', 50, yPosition);
    yPosition += 20;
    
    doc.fontSize(10).fillColor('#666');
    if (invoice.paymentAccountName) {
      doc.text(`Account Name: ${invoice.paymentAccountName}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentAccountNumber) {
      doc.text(`Account Number: ${invoice.paymentAccountNumber}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentBankName) {
      doc.text(`Bank Name: ${invoice.paymentBankName}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentBankCode) {
      doc.text(`Bank Code: ${invoice.paymentBankCode}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.paymentInstructions) {
      doc.text(`Instructions: ${invoice.paymentInstructions}`, 50, yPosition, { width: 500 });
      yPosition += 30;
    }
  }

  // Tax Information
  if (invoice.gstNumber || invoice.taxNumber) {
    doc.fontSize(12).fillColor('#000').text('Tax Information:', 50, yPosition);
    yPosition += 20;
    
    doc.fontSize(10).fillColor('#666');
    if (invoice.gstNumber) {
      doc.text(`GST Number: ${invoice.gstNumber}`, 50, yPosition);
      yPosition += 15;
    }
    if (invoice.taxNumber) {
      doc.text(`Tax Number: ${invoice.taxNumber}`, 50, yPosition);
      yPosition += 15;
    }
    yPosition += 15;
  }

  // Terms and Conditions
  if (invoice.termsAndConditions) {
    doc.fontSize(12).fillColor('#000').text('Terms and Conditions:', 50, yPosition);
    yPosition += 20;
    doc.fontSize(10).fillColor('#666').text(invoice.termsAndConditions, 50, yPosition, { width: 500 });
    yPosition += 30;
  }

  // Notes
  if (invoice.notes) {
    doc.fontSize(12).fillColor('#000').text('Notes:', 50, yPosition);
    yPosition += 20;
    doc.fontSize(10).fillColor('#666').text(invoice.notes, 50, yPosition, { width: 500 });
  }

  // Footer
  doc.fontSize(8).fillColor('#999').text('Thank you for your business!', 50, 750);
  doc.text(`Generated on ${format(new Date(), 'MMMM dd, yyyy')}`, 350, 750);
}