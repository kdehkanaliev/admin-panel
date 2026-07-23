import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';

interface NavStatsLinkProps {
  href: string;
  label?: string;
  className?: string;
}

export const NavStatsLink: React.FC<NavStatsLinkProps> = ({
  href,
  label = 'Statistics',
  className = '',
}) => {
  const location = useLocation();
  const isActive = location.pathname.startsWith(href);
  const Icon = BarChart3;

  return (
    <Link
      to={href}
      data-testid="nav-stats-link"
      className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        isActive
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
      } ${className}`}
    >
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
};
