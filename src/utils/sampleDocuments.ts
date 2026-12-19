import { FULL_CROP, type ScannedDocument, type ScannedPage } from '../types/scanner';

export type SampleTemplateId = 'surat_tugas' | 'surat_lampiran' | 'kwitansi' | 'ktp_id';

/**
 * Generates realistic Indonesian official document scans on an offscreen HTML5 Canvas
 * with subtle real-world uneven lighting/shadow + vibrant colored stamps, logos, and ink
 * so Magic Color, B&W Sharp, Shadow Removal, and 4-point Perspective Crop can be verified live.
 */
export function generateSampleDocumentDataUrl(
  template: SampleTemplateId,
  pageNumber = 1
): { dataUrl: string; width: number; height: number; ocrText: string } {
  const width = 720;
  const height = template === 'ktp_id' ? 460 : 1018; // A4 proportion for documents

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Realistic slightly dim / shadowed paper tone so Magic Color visibly whitens it
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#DFDFDA');
  bgGrad.addColorStop(0.55, '#E7E7E2');
  bgGrad.addColorStop(1, '#CBCBC4');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Diagonal soft shadow across bottom-right corner (simulating handheld phone scan)
  const shadowGrad = ctx.createRadialGradient(
    width * 0.88,
    height * 0.85,
    40,
    width * 0.88,
    height * 0.85,
    width * 0.72
  );
  shadowGrad.addColorStop(0, 'rgba(70, 74, 82, 0.24)');
  shadowGrad.addColorStop(1, 'rgba(70, 74, 82, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(0, 0, width, height);

  if (template === 'surat_tugas') {
    // Official Institution Logo (colored teal & amber emblem)
    ctx.save();
    ctx.fillStyle = '#0D7A6E';
    ctx.beginPath();
    ctx.arc(92, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(92, 66);
    ctx.lineTo(112, 104);
    ctx.lineTo(72, 104);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Letterhead text
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'center';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PEMERINTAH DAERAH SULAWESI TENGAH', 405, 76);
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('DINAS KOMUNIKASI DAN INFORMATIKA', 405, 103);
    ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Jl. Jenderal Sudirman No. 48, Palu · Kode Pos 94111', 405, 124);

    // Double rule under kop surat
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(54, 142);
    ctx.lineTo(666, 142);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(54, 148);
    ctx.lineTo(666, 148);
    ctx.stroke();

    // Document Title
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SURAT PERINTAH TUGAS', 360, 200);
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText('Nomor: 800.1.11.1 / 0428 / DISKOMINFO / 2026', 360, 224);

    // Body paragraphs
    ctx.textAlign = 'left';
    ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#1E293B';
    const lines = [
      'Dasar : Surat Undangan Koordinasi Transformasi Digital Daerah',
      '        Nomor 005/192/BAPPEDA tanggal 14 Desember 2026.',
      '',
      'MEMERINTAHKAN :',
      '',
      'Kepada  : 1. Nama    : H. Ahmad Fauzan, S.Kom., M.T.',
      '             NIP     : 19840512 201001 1 014',
      '             Jabatan : Pranata Komputer Ahli Madya',
      '',
      '          2. Nama    : Siti Rahmawati, S.T.',
      '             NIP     : 19910823 201903 2 009',
      '             Jabatan : Analis Sistem Informasi',
      '',
      'Untuk   : Menghadiri Rapat Evaluasi Infrastruktur Jaringan &',
      '          Digitalisasi Arsip Offline Tanpa Cloud di Makassar',
      '          pada tanggal 20 s.d. 22 Desember 2026.',
      '',
      'Demikian Surat Perintah Tugas ini dibuat untuk dilaksanakan',
      'dengan penuh tanggung jawab dan melaporkan hasilnya.',
    ];
    let y = 278;
    for (const line of lines) {
      if (line.startsWith('MEMERINTAHKAN')) {
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
      } else {
        ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
      }
      ctx.fillText(line, 64, y);
      y += 26;
    }

    // Signature block
    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Ditetapkan di Palu', 420, 775);
    ctx.fillText('Pada tanggal 18 Desember 2026', 420, 796);
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KEPALA DINAS,', 420, 822);

    // Official Blue Circular Stamp (Cap/Stempel) — must remain BLUE in Magic Color!
    ctx.save();
    ctx.translate(425, 865);
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.85)';
    ctx.fillStyle = 'rgba(29, 78, 216, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DISKOMINFO', 0, -4);
    ctx.fillText('SULAWESI TENGAH', 0, 10);
    ctx.restore();

    // Wet Blue Pen Signature — must stay crisp blue ink in Magic Color!
    ctx.save();
    ctx.strokeStyle = '#1E40AF';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(435, 882);
    ctx.bezierCurveTo(458, 835, 482, 838, 476, 875);
    ctx.bezierCurveTo(472, 898, 512, 845, 535, 862);
    ctx.bezierCurveTo(552, 875, 524, 892, 578, 868);
    ctx.moveTo(432, 895);
    ctx.quadraticCurveTo(510, 888, 592, 894);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Drs. Hendra Kusuma, M.Si.', 420, 926);
    ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NIP. 19720315 199803 1 006', 420, 946);

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      width,
      height,
      ocrText:
        'PEMERINTAH DAERAH SULAWESI TENGAH\nDINAS KOMUNIKASI DAN INFORMATIKA\nSURAT PERINTAH TUGAS\nNomor: 800.1.11.1 / 0428 / DISKOMINFO / 2026\nKepada: 1. H. Ahmad Fauzan, S.Kom., M.T. 2. Siti Rahmawati, S.T.\nUntuk: Menghadiri Rapat Evaluasi Infrastruktur Jaringan & Digitalisasi Arsip Offline di Makassar tanggal 20-22 Desember 2026.\nDitetapkan di Palu, 18 Desember 2026 — Kepala Dinas: Drs. Hendra Kusuma, M.Si.',
    };
  }

  if (template === 'surat_lampiran') {
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`LAMPIRAN ${pageNumber} — JADWAL KEGIATAN`, 64, 92);
    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Nomor: 800.1.11.1 / 0428 / DISKOMINFO / 2026', 64, 118);

    // Table header
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(64, 152, 592, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('No', 80, 178);
    ctx.fillText('Tanggal', 132, 178);
    ctx.fillText('Agenda Kegiatan', 268, 178);
    ctx.fillText('Lokasi', 520, 178);

    const rows = [
      ['1', '20 Des 2026', 'Registrasi & Pembukaan Rakor', 'Ballroom A'],
      ['2', '20 Des 2026', 'Paparan Standar Arsip PDF A4/F4', 'Ruang Maleo'],
      ['3', '21 Des 2026', 'Uji Coba Pemindaian Offline', 'Lab Jaringan'],
      ['4', '21 Des 2026', 'Validasi Keamanan Data Lokal', 'Ruang Maleo'],
      ['5', '22 Des 2026', 'Penutupan & Berita Acara', 'Ballroom A'],
    ];

    let ry = 194;
    rows.forEach((row, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(226,232,240,0.45)';
      ctx.fillRect(64, ry, 592, 46);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.strokeRect(64, ry, 592, 46);

      ctx.fillStyle = '#1E293B';
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(row[0], 82, ry + 28);
      ctx.fillText(row[1], 132, ry + 28);
      ctx.fillText(row[2], 268, ry + 28);
      ctx.fillText(row[3], 520, ry + 28);
      ry += 46;
    });

    ctx.fillStyle = '#334155';
    ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Catatan: Seluruh berkas hasil pindaian wajib berformat PDF A4/F4 bersih tanpa watermark.', 64, 480);

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      width,
      height,
      ocrText: `LAMPIRAN ${pageNumber} — JADWAL KEGIATAN\nNomor: 800.1.11.1 / 0428 / DISKOMINFO / 2026\n1. 20 Des 2026: Registrasi & Pembukaan Rakor (Ballroom A)\n2. 20 Des 2026: Paparan Standar Arsip PDF A4/F4 (Ruang Maleo)\n3. 21 Des 2026: Uji Coba Pemindaian Offline (Lab Jaringan)\n4. 22 Des 2026: Penutupan & Berita Acara (Ballroom A)`,
    };
  }

  if (template === 'kwitansi') {
    // Kwitansi border
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 64, width - 84, 540);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(50, 72, width - 100, 524);

    // Header
    ctx.fillStyle = '#0F766E';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KWITANSI PEMBAYARAN', 76, 124);
    ctx.fillStyle = '#334155';
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText('No. KW-2026/XII/0189', 462, 120);

    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(76, 146);
    ctx.lineTo(644, 146);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    const fields = [
      ['Sudah terima dari', ': Bendahara Pengeluaran Operasional'],
      ['Uang sejumlah', ': Dua Juta Empat Ratus Lima Puluh Ribu Rupiah'],
      ['Untuk pembayaran', ': Pengadaan Kertas A4/F4 & Pemeliharaan Printer'],
      ['', '  Kantor Periode Desember 2026 (Nota Terlampir)'],
    ];
    let fy = 192;
    for (const [k, v] of fields) {
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(k, 76, fy);
      ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(v, 232, fy);
      fy += 38;
    }

    // Nominal box
    ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
    ctx.fillRect(76, 370, 265, 56);
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2;
    ctx.strokeRect(76, 370, 265, 56);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('Rp 2.450.000,-', 96, 406);

    // Red "LUNAS" rectangular stamp — stays vivid RED in Magic Color!
    ctx.save();
    ctx.translate(470, 398);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4;
    ctx.strokeRect(-72, -26, 144, 52);
    ctx.fillStyle = '#DC2626';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LUNAS', 0, 9);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Palu, 17 Desember 2026', 442, 488);
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CV. Maleo Digital Nusantara', 442, 564);

    // Blue pen signature
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(458, 536);
    ctx.bezierCurveTo(476, 504, 502, 548, 524, 514);
    ctx.bezierCurveTo(540, 496, 558, 540, 588, 518);
    ctx.stroke();

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      width,
      height,
      ocrText:
        'KWITANSI PEMBAYARAN\nNo. KW-2026/XII/0189\nSudah terima dari: Bendahara Pengeluaran Operasional\nUang sejumlah: Dua Juta Empat Ratus Lima Puluh Ribu Rupiah (Rp 2.450.000,-)\nUntuk pembayaran: Pengadaan Kertas A4/F4 & Pemeliharaan Printer Kantor Periode Desember 2026\nStatus: LUNAS — Palu, 17 Desember 2026 (CV. Maleo Digital Nusantara)',
    };
  }

  // Kartu Identitas (KTP/ID Card sample)
  ctx.fillStyle = '#CBE7F5';
  ctx.fillRect(36, 36, width - 72, height - 72);
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.fillStyle = '#0C4A6E';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KARTU IDENTITAS PEGAWAI · CONTOH SCAN ID', width / 2, 76);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillText('ID : 7271-0418-1290-0002', 64, 128);
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Nama       : RIZKY PRATAMA PUTRA', 64, 168);
  ctx.fillText('Unit Kerja : Bidang Aplikasi & Persandian', 64, 200);
  ctx.fillText('Jabatan    : Pengelola Arsip Digital', 64, 232);
  ctx.fillText('Wilayah    : Kota Palu, Sulawesi Tengah', 64, 264);
  ctx.fillText('Berlaku    : SEUMUR HIDUP', 64, 296);

  // Red photo portrait placeholder silhouette
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(520, 120, 132, 172);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(586, 176, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(586, 258, 44, Math.PI, 0);
  ctx.fill();

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    width,
    height,
    ocrText:
      'KARTU IDENTITAS PEGAWAI\nID: 7271-0418-1290-0002\nNama: RIZKY PRATAMA PUTRA\nUnit Kerja: Bidang Aplikasi & Persandian\nJabatan: Pengelola Arsip Digital\nWilayah: Kota Palu, Sulawesi Tengah',
  };
}

export function createSeedDocuments(): ScannedDocument[] {
  const now = Date.now();
  const suratP1 = generateSampleDocumentDataUrl('surat_tugas', 1);
  const suratP2 = generateSampleDocumentDataUrl('surat_lampiran', 2);
  const kwitansiP1 = generateSampleDocumentDataUrl('kwitansi', 1);
  const ktpP1 = generateSampleDocumentDataUrl('ktp_id', 1);

  const makePage = (
    id: string,
    sample: { dataUrl: string; width: number; height: number; ocrText: string },
    filter: ScannedPage['filter'] = 'magic_color'
  ): ScannedPage => ({
    id,
    rawDataUrl: sample.dataUrl,
    filter,
    rotation: 0,
    crop: { ...FULL_CROP },
    ocrText: sample.ocrText,
    width: sample.width,
    height: sample.height,
    estimatedBytes: Math.round(sample.dataUrl.length * 0.74),
  });

  return [
    {
      id: 'doc-surat-tugas-01',
      title: 'Surat Tugas Rakor Makassar 2026',
      folder: 'Surat Tugas',
      tags: ['Resmi', 'Dinas'],
      createdAt: now - 1000 * 60 * 35,
      updatedAt: now - 1000 * 60 * 12,
      paperSize: 'F4',
      pages: [
        makePage('page-st-1', suratP1, 'magic_color'),
        makePage('page-st-2', suratP2, 'magic_color'),
      ],
    },
    {
      id: 'doc-kwitansi-02',
      title: 'Kwitansi Pengadaan Kertas A4-F4',
      folder: 'Kwitansi',
      tags: ['Keuangan', 'Lunas'],
      createdAt: now - 1000 * 60 * 60 * 5,
      updatedAt: now - 1000 * 60 * 60 * 4,
      paperSize: 'A4',
      pages: [makePage('page-kw-1', kwitansiP1, 'magic_color')],
    },
    {
      id: 'doc-ktp-03',
      title: 'Kartu Identitas Pegawai - Rizky',
      folder: 'KTP/Identitas',
      tags: ['Identitas'],
      createdAt: now - 1000 * 60 * 60 * 26,
      updatedAt: now - 1000 * 60 * 60 * 24,
      paperSize: 'A4',
      pages: [makePage('page-id-1', ktpP1, 'original')],
    },
  ];
}
