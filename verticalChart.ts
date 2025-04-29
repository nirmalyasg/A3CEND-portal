/**
 * Draws a frequency distribution chart for responses
 * Enhanced with better styling and layout - VERTICAL BAR CHART
 */
function drawFrequencyDistribution(doc: PDFKit.PDFDocument, distribution: Record<string, number>): void {
  // Bail out if the distribution is empty
  if (!distribution || Object.keys(distribution).length === 0) {
    doc.moveDown(1)
       .fontSize(10)
       .font('Helvetica')
       .text('No response distribution data available.', { align: 'center' });
    doc.moveDown(1);
    return;
  }
  
  doc.moveDown(1);
  const startY = doc.y;
  
  // Draw title with better styling
  doc.fontSize(12)
     .font('Helvetica-Bold')
     .text('Response Distribution', { align: 'center' });
  
  // Calculate available space
  const availableWidth = doc.page.width - 100; // 50px margin on each side
  
  // Find the maximum frequency to scale the chart properly
  const maxFrequency = Math.max(1, ...Object.values(distribution));
  
  // Sort entries by rating for better visualization (1 to 5)
  const sortedEntries = Object.entries(distribution)
    .sort(([ratingA], [ratingB]) => {
      return parseInt(ratingA) - parseInt(ratingB);
    });
  
  // Chart dimensions with improved sizing for VERTICAL bars
  const barWidth = 40;                // Width of each vertical bar
  const barGap = 20;                  // Gap between bars
  const maxBarHeight = 120;           // Maximum height for bars
  const labelHeight = 20;             // Height for labels below bars
  const valueHeight = 20;             // Height for values above bars
  const totalBarWidth = sortedEntries.length * (barWidth + barGap); // Total width needed for all bars
  
  // Calculate starting position to center the chart
  const chartStartX = (doc.page.width - totalBarWidth) / 2;
  const chartStartY = startY + 30; // Space for title and axis labels
  const chartBottomY = chartStartY + maxBarHeight; // Y position of x-axis
  
  // Draw X and Y axes for the chart
  doc.moveTo(chartStartX - 10, chartStartY)
     .lineTo(chartStartX - 10, chartBottomY + 5)
     .stroke(); // Y axis
  
  doc.moveTo(chartStartX - 10, chartBottomY)
     .lineTo(chartStartX + totalBarWidth, chartBottomY)
     .stroke(); // X axis
  
  // Draw Y-axis labels (number of responses)
  for (let i = 0; i <= 4; i++) {
    const value = Math.ceil(maxFrequency * i / 4);
    const yPos = chartBottomY - (i * maxBarHeight / 4);
    
    // Draw tick mark
    doc.moveTo(chartStartX - 15, yPos)
       .lineTo(chartStartX - 10, yPos)
       .stroke();
    
    // Draw value
    doc.fontSize(8)
       .font('Helvetica')
       .text(value.toString(), chartStartX - 30, yPos - 4, { width: 20, align: 'right' });
  }
  
  // Y-axis label
  doc.fontSize(9)
     .font('Helvetica-Bold')
     .text('Number of Responses', chartStartX - 60, chartStartY + maxBarHeight/2 - 20, { width: 50, align: 'center' });
  
  // Color palette for bars based on rating values
  const getBarColor = (rating: number | string): string => {
    const ratingNum = typeof rating === 'string' ? parseInt(rating) : rating;
    switch(ratingNum) {
      case 1: return '#ef4444'; // Red for low ratings
      case 2: return '#f97316'; // Orange for below average
      case 3: return '#facc15'; // Yellow for average
      case 4: return '#84cc16'; // Light green for good
      case 5: return '#22c55e'; // Green for excellent
      default: return '#8884d8'; // Purple default
    }
  };
  
  // Calculate total responses for percentage
  const totalResponses = Object.values(distribution).reduce((sum, val) => sum + val, 0);
  
  // Draw each vertical bar
  sortedEntries.forEach(([rating, frequency], index) => {
    const barX = chartStartX + (index * (barWidth + barGap));
    const barHeight = Math.max(5, (frequency / maxFrequency) * maxBarHeight); // Minimum height of 5px
    const barY = chartBottomY - barHeight;
    const barColor = getBarColor(rating);
    
    // Draw vertical bar with rounded top corners
    doc.roundedRect(barX, barY, barWidth, barHeight, { topLeft: 3, topRight: 3 })
       .fillColor(barColor)
       .fill();
    
    // Draw rating number below the bar
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000')
       .text(rating, barX, chartBottomY + 5, { width: barWidth, align: 'center' });
    
    // Draw frequency count above the bar
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#000')
       .text(frequency.toString(), barX, barY - 15, { width: barWidth, align: 'center' });
    
    // Add percentage calculation as a small label
    const percentage = totalResponses > 0 ? Math.round((frequency / totalResponses) * 100) : 0;
    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#555')
       .text(`(${percentage}%)`, barX, barY - 25, { width: barWidth, align: 'center' });
  });
  
  // Draw chart legend/key below the chart
  doc.moveDown(9); // Move down enough to clear the chart
  doc.fontSize(9)
     .font('Helvetica-Bold')
     .fillColor('#000')
     .text('Rating Scale: 1=Needs Development, 2=Developing, 3=Meets Expectations, 4=Exceeds Expectations, 5=Outstanding', 
           { align: 'center', width: availableWidth });
  
  doc.moveDown(1.5); // Space after chart
}