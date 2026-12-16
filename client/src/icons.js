import React from 'react';

const Icon = ({ children }) => (
  <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const SunIcon = () => <Icon><circle cx="10" cy="10" r="3.4" /><path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M4.5 15.5l1.1-1.1M14.4 5.6l1.1-1.1" /></Icon>;
export const MoonIcon = () => <Icon><path d="M16.6 12.1A7 7 0 0 1 7.9 3.4a7 7 0 1 0 8.7 8.7Z" /></Icon>;
export const HelpIcon = () => <Icon><path d="M7.6 7.4a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.3 1-1.3 2" /><path d="M10 14.6v.1" /></Icon>;
export const CloseIcon = () => <Icon><path d="m5.5 5.5 9 9M14.5 5.5l-9 9" /></Icon>;
export const BackIcon = () => <Icon><path d="m12 4.5-5.5 5.5 5.5 5.5" /></Icon>;
export const NextIcon = () => <Icon><path d="m8 4.5 5.5 5.5L8 15.5" /></Icon>;
