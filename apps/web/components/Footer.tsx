import FooterLinks from './FooterLinks';
import FooterSubscribe from './FooterSubscribe';


export default function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-16 lg:grid-cols-4">
        {/* 3/4 Links */}
        <div className="lg:col-span-3">
          <FooterLinks />
        </div>

        {/* 1/4 Email */}
        <div className="lg:col-span-1">
          <FooterSubscribe />
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 text-sm text-gray-500">
          <span>© {new Date().getFullYear()} Kvuli</span>
          <span>All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
