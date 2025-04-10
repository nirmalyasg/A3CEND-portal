import React from 'react';

interface LogoProps {
  className?: string;
  height?: number;
  width?: number;
  showText?: boolean;
}

/**
 * A3CEND Logo component that renders the logo from the public directory
 */
export const Logo: React.FC<LogoProps> = ({ 
  className = '', 
  height = 40,
  width,
  showText = false
}) => {
  return (
    <div className={`flex items-center ${className}`}>
      <img 
        src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400" 
        alt="A3CEND" 
        style={{ 
          height: `${height}px`,
          width: width ? `${width}px` : 'auto',
          objectFit: 'contain' 
        }} 
      />
      {showText && (
        <span className="ml-2 font-bold text-primary">A3CEND</span>
      )}
    </div>
  );
};

export default Logo;