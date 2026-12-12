import { NavLink } from 'react-router-dom';

// Thanh dưới của bé: Học / Quà của con.
export function KidNav({ badge = 0 }: { badge?: number }) {
  return (
    <nav className="kid-nav" aria-label="Điều hướng">
      <NavLink to="/" end>
        Học
      </NavLink>
      <NavLink to="/qua">
        Quà của con
        {badge > 0 && (
          <span className="badge" aria-label={`${badge} việc cần làm`}>
            {badge}
          </span>
        )}
      </NavLink>
    </nav>
  );
}
