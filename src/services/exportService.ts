import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Match } from '../types/cricket';

export class ExportService {
  /**
   * Captures any HTML element by id and downloads it as a PNG image
   */
  public static async downloadElementAsImage(elementId: string, filename: string): Promise<void> {
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Element with id ${elementId} not found.`);
    }

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#070C09'
    });

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Generates a clean PDF scorecard for the match
   */
  public static generateMatchPdf(match: Match): void {
    const doc = new jsPDF();

    // Header banner
    doc.setFillColor(7, 12, 9);
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(16, 185, 129); // Emerald
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('SKYHIGH CRICKET', 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(245, 158, 11); // Gold
    doc.text('EVERY BALL. EVERY RUN. EVERY MOMENT.', 14, 25);

    doc.setFontSize(9);
    doc.setTextColor(180, 180, 180);
    doc.text(`${match.name} | ${match.venue} | ${match.date}`, 14, 33);

    let y = 50;

    // Match Result Banner
    doc.setFillColor(27, 46, 35);
    doc.roundedRect(14, y, 182, 16, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(match.result?.summary || `${match.status.toUpperCase()} - Innings in progress`, 20, y + 10);

    y += 26;

    // Helper to print innings details
    const printInnings = (innNumber: number, inn: any, battingTeamName: string) => {
      doc.setFillColor(16, 185, 129);
      doc.rect(14, y, 182, 8, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Innings ${innNumber}: ${battingTeamName} - ${inn.totalRuns}/${inn.totalWickets} (${inn.oversFormatted} ov)`,
        18,
        y + 6
      );

      y += 14;

      // Table Header: Batting
      doc.setTextColor(80, 80, 80);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Batter', 18, y);
      doc.text('Runs', 110, y);
      doc.text('Balls', 130, y);
      doc.text('4s', 150, y);
      doc.text('6s', 165, y);
      doc.text('SR', 180, y);

      y += 4;
      doc.setDrawColor(200, 200, 200);
      doc.line(14, y, 196, y);
      y += 5;

      // Batting rows
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(20, 20, 20);
      const batters = Object.values(inn.battingStats || {});
      for (const b of batters as any[]) {
        doc.text(b.playerName + (b.isOut ? '' : ' *'), 18, y);
        doc.text(String(b.runs), 110, y);
        doc.text(String(b.ballsFaced), 130, y);
        doc.text(String(b.fours), 150, y);
        doc.text(String(b.sixes), 165, y);
        doc.text(String(b.strikeRate), 180, y);
        y += 6;
      }

      // Extras & Total
      y += 2;
      doc.setFont('helvetica', 'bold');
      doc.text(`Extras: ${inn.extrasBreakdown.total} (w ${inn.extrasBreakdown.wides}, nb ${inn.extrasBreakdown.noBalls}, b ${inn.extrasBreakdown.byes}, lb ${inn.extrasBreakdown.legByes})`, 18, y);
      y += 8;

      // Table Header: Bowling
      doc.setTextColor(80, 80, 80);
      doc.text('Bowler', 18, y);
      doc.text('Overs', 110, y);
      doc.text('Maidens', 130, y);
      doc.text('Runs', 150, y);
      doc.text('Wickets', 165, y);
      doc.text('Econ', 180, y);

      y += 4;
      doc.line(14, y, 196, y);
      y += 5;

      // Bowling rows
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(20, 20, 20);
      const bowlers = Object.values(inn.bowlingStats || {});
      for (const bow of bowlers as any[]) {
        doc.text(bow.playerName, 18, y);
        doc.text(bow.overs, 110, y);
        doc.text(String(bow.maidens), 130, y);
        doc.text(String(bow.runsConceded), 150, y);
        doc.text(String(bow.wickets), 165, y);
        doc.text(String(bow.economy), 180, y);
        y += 6;
      }

      y += 10;
    };

    const team1Name = match.innings1.battingTeamId === match.teamA.id ? match.teamA.name : match.teamB.name;
    printInnings(1, match.innings1, team1Name);

    if (match.innings2 && y < 240) {
      const team2Name = match.innings2.battingTeamId === match.teamA.id ? match.teamA.name : match.teamB.name;
      printInnings(2, match.innings2, team2Name);
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Powered by SKYHIGH CRICKET - Professional Cricket Platform', 14, 285);

    doc.save(`${match.name.replace(/[^a-zA-Z0-9]/g, '_')}_Scorecard.pdf`);
  }

  /**
   * Generates WhatsApp formatted message and share link
   */
  public static getWhatsAppShareUrl(match: Match): string {
    const curInn = match.currentInningsNumber === 1 ? match.innings1 : match.innings2 || match.innings1;
    const battingTeam = curInn.battingTeamId === match.teamA.id ? match.teamA.name : match.teamB.name;

    const text = `🏏 *SKYHIGH CRICKET - LIVE SCORE*
🏆 ${match.name}
📍 ${match.venue}

⚡ *${battingTeam}*: ${curInn.totalRuns}/${curInn.totalWickets} (${curInn.oversFormatted} ov)
📢 ${match.result?.summary || 'Match in progress!'}

Track live ball-by-ball score at:
${window.location.origin}/#/match/${match.id}/live
`;

    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  }
}

