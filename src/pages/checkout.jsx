import { useEffect } from 'react';
import '../styles/header.css';
import '../styles/checkout.css';

import { render } from '../lib/render';
import { goBack } from '../lib/navigation';
import { OrderSummary, PromoBox, ShippingFields, SubmitButton, useCheckout } from '../components/Checkout';
import { PageHeader, PageNav } from '../components/SubPageChrome';

function CheckoutPage() {
  const checkout = useCheckout();
  const { prefill } = checkout;
  useEffect(prefill, [prefill]);

  return (
    <>
      <PageHeader />
      <div className="checkout-page-content">
        <div className="back-to-cart">
          <a href="/cart.html" onClick={(e) => { e.preventDefault(); goBack('/cart.html'); }}>← Back to Cart</a>
        </div>
        <div id="checkout-modal" className="modal-overlay">
          <div className="checkout-modal-content" style={{ boxShadow: 'none', borderRadius: 0, maxWidth: '100%' }}>
            <div className="checkout-body" style={{ padding: '10px 0' }}>
              <OrderSummary checkout={checkout} />
              <form id="checkout-form" onSubmit={checkout.proceed}>
                <ShippingFields checkout={checkout} headingSpacing={15} />
                <PromoBox checkout={checkout} />
                <SubmitButton checkout={checkout} />
              </form>
            </div>
          </div>
        </div>
      </div>
      <PageNav />
    </>
  );
}

render(<CheckoutPage />);
