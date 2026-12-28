import ReceiptPrinterEncoder from '@point-of-sale/receipt-printer-encoder';
import WebBluetoothReceiptPrinter from '@point-of-sale/webbluetooth-receipt-printer';
import { formatRupiah, formatDateID } from '@/utils/format';

let bluetoothPrinter = null;
let isPrinterConnected = false;

export const isWebBluetoothSupported = () => {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
};

const padLine = (left, right, width = 32) => {
  const l = String(left || '');
  const r = String(right || '');
  const space = Math.max(1, width - l.length - r.length);
  return `${l}${' '.repeat(space)}${r}`;
};

export const encodeThermalReceipt = (receipt) => {
  const encoder = new ReceiptPrinterEncoder({
    language: 'esc-pos',
    columns: 32,
  });

  const items = receipt.items || [];
  const total = Number(receipt.total_price || 0);
  const paid = Number(receipt.dp_amount || 0);
  const remaining = Math.max(0, total - paid);

  let chain = encoder
    .initialize()
    .align('center')
    .bold(true)
    .line('FUAH MAKEUP')
    .bold(false)
    .line('Wedding Makeup & Gallery')
    .line('--------------------------------')
    .align('left')
    .line(padLine('Kode', receipt.booking_code || '-'))
    .line(padLine('Penyewa', (receipt.customer_name || '-').slice(0, 20)))
    .line(padLine('HP/WA', receipt.customer_phone || '-'))
    .line(padLine('Tgl Sewa', formatDateID(receipt.rental_date)))
    .line(padLine('Kembali', receipt.return_date ? formatDateID(receipt.return_date) : '-'))
    .line('--------------------------------');

  items.forEach((item) => {
    chain = chain
      .bold(true)
      .line((item.gown_name || item.name || '-').slice(0, 32))
      .bold(false)
      .line(padLine(item.gown_code || item.code || '', formatRupiah(item.rental_price)));
  });

  chain = chain
    .line('--------------------------------')
    .bold(true)
    .line(padLine('TOTAL', formatRupiah(total)))
    .bold(false)
    .line(padLine('DIBAYAR/DP', formatRupiah(paid)))
    .line(padLine('SISA', formatRupiah(remaining)))
    .line(padLine('STATUS', String(receipt.payment_status || 'dp').toUpperCase()));

  if (receipt.notes) {
    chain = chain.line('--------------------------------').line(`Catatan: ${receipt.notes}`);
  }

  return chain
    .line('--------------------------------')
    .align('center')
    .line('Terima kasih atas')
    .line('kepercayaan Anda')
    .newline()
    .newline()
    .newline()
    .cut()
    .encode();
};

export const printReceiptBluetooth = async (receipt) => {
  if (!isWebBluetoothSupported()) {
    throw new Error('Browser tidak mendukung Web Bluetooth. Gunakan Chrome di Android/Desktop atau Print Manual.');
  }

  if (!bluetoothPrinter) {
    bluetoothPrinter = new WebBluetoothReceiptPrinter();
    bluetoothPrinter.addEventListener('connected', () => {
      isPrinterConnected = true;
    });
    bluetoothPrinter.addEventListener('disconnected', () => {
      isPrinterConnected = false;
    });
  }

  if (!isPrinterConnected) {
    await new Promise((resolve, reject) => {
      const onConnected = () => {
        bluetoothPrinter.removeEventListener('connected', onConnected);
        resolve();
      };
      bluetoothPrinter.addEventListener('connected', onConnected);
      Promise.resolve(bluetoothPrinter.connect()).catch((err) => {
        bluetoothPrinter.removeEventListener('connected', onConnected);
        reject(err);
      });
    });
  }

  const data = encodeThermalReceipt(receipt);
  await bluetoothPrinter.print(data);
};

export const printReceiptManual = (receipt) => {
  const items = receipt.items || [];
  const total = Number(receipt.total_price || 0);
  const paid = Number(receipt.dp_amount || 0);
  const remaining = Math.max(0, total - paid);

  const win = window.open('', '_blank', 'width=360,height=640');
  if (!win) {
    throw new Error('Popup diblokir browser. Izinkan popup untuk mencetak struk.');
  }

  const itemsHtml = items
    .map(
      (item) => `
      <div class="item">
        <div class="item-name">${item.gown_name || item.name || '-'}</div>
        <div class="row">
          <span>${item.gown_code || item.code || ''}</span>
          <span>${formatRupiah(item.rental_price)}</span>
        </div>
      </div>`
    )
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Struk ${receipt.booking_code || 'Fuah Makeup'}</title>
  <style>
    @page { size: 58mm auto; margin: 4mm; }
    body {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      width: 54mm;
      margin: 0 auto;
      color: #111;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .title { font-size: 15px; font-weight: bold; letter-spacing: 0.5px; }
    .divider { border-top: 1px dashed #333; margin: 8px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; margin: 2px 0; }
    .item { margin-bottom: 6px; }
    .item-name { font-weight: bold; }
  </style>
</head>
<body>
  <div class="center">
    <div class="title">FUAH MAKEUP</div>
    <div>Wedding Makeup &amp; Gallery</div>
  </div>
  <div class="divider"></div>
  <div class="row"><span>Kode</span><span class="bold">${receipt.booking_code || '-'}</span></div>
  <div class="row"><span>Penyewa</span><span>${receipt.customer_name || '-'}</span></div>
  <div class="row"><span>HP/WA</span><span>${receipt.customer_phone || '-'}</span></div>
  <div class="row"><span>Tgl Sewa</span><span>${formatDateID(receipt.rental_date)}</span></div>
  <div class="row"><span>Kembali</span><span>${receipt.return_date ? formatDateID(receipt.return_date) : '-'}</span></div>
  <div class="divider"></div>
  ${itemsHtml}
  <div class="divider"></div>
  <div class="row bold"><span>TOTAL</span><span>${formatRupiah(total)}</span></div>
  <div class="row"><span>DIBAYAR / DP</span><span>${formatRupiah(paid)}</span></div>
  <div class="row"><span>SISA</span><span>${formatRupiah(remaining)}</span></div>
  <div class="row"><span>STATUS</span><span>${String(receipt.payment_status || 'dp').toUpperCase()}</span></div>
  ${receipt.notes ? `<div class="divider"></div><div>Catatan: ${receipt.notes}</div>` : ''}
  <div class="divider"></div>
  <div class="center">
    <div>Terima kasih atas</div>
    <div>kepercayaan Anda</div>
  </div>
  <script>
    window.onload = function() {
      window.print();
      setTimeout(function() { window.close(); }, 300);
    };
  </script>
</body>
</html>`);
  win.document.close();
};
