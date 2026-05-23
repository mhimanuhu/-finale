import { Link, useLocation } from 'react-router-dom';

const Navbar = () => {
  const location = useLocation();

  const links = [
    { path: '/', label: 'Command Center' },
    { path: '/visual', label: '3D Visual Ops' },
    { path: '/volunteer/V4', label: 'Staff Mobile (V4)' },
  ];

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex gap-1 p-1 bg-black/80 backdrop-blur-xl rounded-full border border-white/20 shadow-2xl pointer-events-auto">
      {links.map((link) => {
        // Precise matching for the active state
        const isActive = 
          (link.path === '/' && location.pathname === '/') || 
          (link.path !== '/' && location.pathname.startsWith(link.path));
        
        return (
          <Link
            key={link.path}
            to={link.path}
            className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all whitespace-nowrap ${
              isActive 
                ? 'bg-ops-cyan text-black shadow-[0_0_15px_#00d4ff]' 
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </div>
  );
};

export default Navbar;
