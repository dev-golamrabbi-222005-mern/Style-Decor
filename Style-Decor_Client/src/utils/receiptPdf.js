export async function downloadPaymentReceiptPdf(payment) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const trackingId = payment.trackingId || "N/A";

  // Header band
  doc.setFillColor(96, 93, 255);
  doc.rect(0, 0, 210, 36, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text("Style Decor", 18, 20);
  doc.setFontSize(10);
  doc.text("OFFICIAL PAYMENT RECEIPT", 18, 28);

  // Body details
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  let y = 52;

  const rows = [
    ["Package Name", payment.packageName || "Style Decor Service"],
    ["Tracking ID", trackingId],
    ["Transaction ID", payment.transactionId || "N/A"],
    ["Customer Email", payment.customerEmail || "N/A"],
    [
      "Payment Date",
      payment.paidAt ? new Date(payment.paidAt).toLocaleString("en-US") : "N/A",
    ],
    ["Payment Status", String(payment.paymentStatus || "Paid").toUpperCase()],
    ["Amount Paid", `BDT ${Number(payment.amount || 0).toLocaleString()}`],
  ];

  rows.forEach(([label, val]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, 18, y);
    doc.setFont("helvetica", "normal");
    doc.text(String(val), 72, y);
    doc.setDrawColor(226, 232, 240);
    doc.line(18, y + 4, 192, y + 4);
    y += 14;
  });

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Thank you for choosing Style Decor. Support: support@styledecor.com",
    18,
    y + 14
  );

  doc.save(`StyleDecor-Receipt-${trackingId}.pdf`);
}
