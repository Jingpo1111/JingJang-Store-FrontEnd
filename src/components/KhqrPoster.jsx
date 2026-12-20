// Official-style ABA KHQR standee (also the node that gets exported as a PNG).
export default function KhqrPoster({ ref, amount, qrImage, loading }) {
  return (
    <div className="aba-poster" id="poster-aba" ref={ref}>
        {/* Loading Overlay */}
        <div className="standee-loading" id="loading-aba" style={{ display: loading ? 'flex' : 'none' }}>
            <div className="standee-spinner"></div>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#003853' }}>Generating Live KHQR...</span>
        </div>

        {/* Top Header: ABA' QR */}
        <div className="aba-poster-header">
            <div className="aba-qr-logo-text">
                <span className="aba-letters">ABA</span>
                <span className="aba-apostrophe">'</span>
                <span className="aba-qr-part">QR</span>
            </div>
        </div>

        {/* Center White Card with Signature Red Banner */}
        <div className="khqr-white-card">
            <div className="card-red-banner-svg">
                <svg viewBox="0 0 336 52" width="100%" height="52" style={{ display: 'block' }}>
                    <path d="M 0 0 L 310 0 L 336 26 L 336 52 L 0 52 Z" fill="#E11926" />
                    <g fill="#ffffff" transform="translate(111, 13)">
                        {/* K */}
                        <path d="M 0 0 h 6 v 10 l 9 -10 h 7.5 l -10.5 11.5 l 11.5 14.5 h -7.5 l -10 -13 v 13 h -6 z" />
                        {/* H */}
                        <path d="M 30 0 h 6 v 10 h 10 v -10 h 6 v 26 h -6 v -11 h -10 v 11 h -6 z" />
                        {/* Q */}
                        <path d="M 72 0 c 7 0 12 5.5 12 13 c 0 3.5 -1.2 6.5 -3.5 9 l 4.5 4 h -7.5 l -2.5 -2.5 c -1 0.4 -2 0.5 -3 0.5 c -7 0 -12 -5.5 -12 -13 c 0 -7.5 5 -13 12 -13 z m 0 5.5 c -4 0 -6.5 3 -6.5 7.5 c 0 4.5 2.5 7.5 6.5 7.5 c 4 0 6.5 -3 6.5 -7.5 c 0 -4.5 -2.5 -7.5 -6.5 -7.5 z" />
                        {/* R */}
                        <path d="M 92 0 h 12 c 5.5 0 9.5 3.5 9.5 8.5 c 0 3.5 -2 6.5 -5.5 7.5 l 7 10 h -7.5 l -6.5 -9.5 h -3 v 9.5 h -6 z m 6 5 v 6.5 h 6 c 2 0 3.5 -1.2 3.5 -3.2 c 0 -2 -1.5 -3.3 -3.5 -3.3 z" />
                    </g>
                </svg>
            </div>

            <div className="card-content-body">
                <div className="card-merchant-name">JingJang Store</div>
                <div className="card-amount-line">
                    <span id="disp-amount-num-aba">{amount.toFixed(2)}</span>
                    <span className="card-amount-currency" id="disp-amount-curr-aba">USD</span>
                </div>
                <div className="card-dashed-divider"></div>

                {/* QR Canvas with Embedded Logo Badge */}
                <div className="qr-canvas-holder">
                    <img id="qr-img-aba" className="qr-main-image" src={qrImage} alt="ABA KHQR Payment Code" />
                    <div className="center-logo-badge">
                        <img src="/favicon.png" alt="Store Logo" />
                    </div>
                </div>
            </div>
        </div>

        {/* Account Row */}
        <div className="aba-account-row">
            <div className="aba-acc-left">
                <div className="aba-curr-icon-circle">$</div>
                <div className="aba-account-text">គណនី USD:</div>
            </div>
            <div className="aba-account-num">010 777 268</div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="aba-bottom-bar">
            <div className="aba-bank-name">
                <span>ABA</span><span className="aba-apostrophe-sm">'</span><span>BANK</span>
            </div>
            <div className="aba-bank-pipe">|</div>
            <div className="aba-nbc-group">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#E11926">
                    <rect x="4" y="4" width="7" height="7" rx="1" />
                    <rect x="13" y="4" width="7" height="7" rx="1" />
                    <rect x="4" y="13" width="7" height="7" rx="1" />
                </svg>
                <span>NATIONAL BANK<br />OF CANADA GROUP</span>
            </div>
        </div>
    </div>
  );
}
