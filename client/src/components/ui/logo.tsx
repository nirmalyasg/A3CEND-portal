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
        src="https://lh3.googleusercontent.com/pw/AP1GczPjfz6qD0PDNm5wP9vWyA6CWcVz1wAdyK7wmuFRy1tT5PYIBKt5uDw4EobltZiJ6WEDyScG1CdsR1vknS31ogQGh8EfqXkKbYuO398R0ds94OMohzeS=w2400" 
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