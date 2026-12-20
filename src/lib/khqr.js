// Client-side EMVCo KHQR builder (dynamic QR with amount even if the backend is offline)
function clientCRC16(s) {
  let c = 0xFFFF;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

export function buildClientABAKHQR(amount, currency = 'USD') {
  const len = s => String(s.length).padStart(2, '0');
  const isUSD = currency.toUpperCase() === 'USD';
  const cur = isUSD ? '840' : '116';
  const amt = isUSD ? Number(amount).toFixed(2) : String(Math.round(amount));

  const bankId = 'abaakhppxxx@abaa';
  const bakongAccountId = '008473255'; // Bakong Account ID: MUST be 008473255 so other Bakong banks can scan
  const accountNumber = '010777270';
  const accountDual = '010777268';
  const p2pToken = '6C87B76C22F9';
  const beneficiaryName = 'JINGPO PHAI';
  const merchantCity = 'Phnom Penh';

  // Tag 29: Bakong Account for all Bakong member banks
  const tag29Data = '00' + len(bankId) + bankId + '01' + len(bakongAccountId) + bakongAccountId + '0208ABA Bank';
  // Tag 40: ABA P2P & Dual currency token for ABA Mobile app
  const tag40Data = '0006abaP2P0112' + p2pToken + '02' + len(accountNumber) + accountNumber + '03' + len(accountDual) + accountDual + '0404Dual';
  const poi = Number(amount) > 0 ? '12' : '11';

  let s = '0002010102' + poi
    + '29' + len(tag29Data) + tag29Data
    + '40' + len(tag40Data) + tag40Data
    + '52045999'
    + '5303' + cur;

  if (Number(amount) > 0) {
    s += '54' + len(amt) + amt;
  }

  s += '5802KH'
    + '59' + len(beneficiaryName) + beneficiaryName
    + '6010' + merchantCity;

  // Tag 99: Mandatory 13-digit millisecond timestamps for Dynamic QR (010212)
  if (poi === '12') {
    const now = Date.now();
    const expiry = now + (15 * 60 * 1000);
    const tag99Data = '0013' + String(now) + '0113' + String(expiry);
    s += '99' + len(tag99Data) + tag99Data;
  }

  s += '6304';
  return s + clientCRC16(s);
}
