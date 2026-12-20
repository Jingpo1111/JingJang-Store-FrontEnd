// Header + bottom navigation for the standalone cart, checkout and payment pages.
import Header from './Header';
import BottomNav from './BottomNav';
import { goBack } from '../lib/navigation';

const HREFS = {
  home: '/index.html',
  about: '/index.html?page=about',
  contact: '/index.html?page=contact',
  cart: '/cart.html',
  profile: '/index.html?openProfile=true',
};

export function PageHeader() {
  return (
    <Header
      onLogo={() => goBack('/index.html')}
      onLogout={() => { window.location.href = '/index.html?logout=true'; }}
      onProfile={() => { window.location.href = HREFS.profile; }}
    />
  );
}

export function PageNav({ active }) {
  const select = (tab) => {
    if (tab === active) return;
    if (tab === 'home') goBack('/index.html');
    else window.location.href = HREFS[tab];
  };
  return <BottomNav active={active} hrefs={HREFS} onSelect={select} />;
}
