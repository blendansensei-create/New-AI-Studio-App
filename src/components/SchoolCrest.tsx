import React from 'react';

interface SchoolCrestProps {
  size?: number;
  customCrestUrl?: string;
  className?: string;
}

/**
 * St. Kieran's Primary School Crest
 * Forest green, parchment, and antique gold heraldic shield featuring an open book
 * of learning and guiding star. Supports teacher-uploaded official crest override.
 */
export const SchoolCrest: React.FC<SchoolCrestProps> = ({
  size = 40,
  customCrestUrl,
  className = '',
}) => {
  if (customCrestUrl) {
    return (
      <img
        src={customCrestUrl}
        alt="St. Kieran's Primary School Crest"
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={`object-contain shrink-0 rounded-lg ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      role="img"
      aria-label="St. Kieran's Primary School Crest"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M128 14 L224 44 V126 C224 184 182 225 128 242 C74 225 32 184 32 126 V44 L128 14 Z"
        fill="#F7F4EC"
        stroke="#B68D40"
        strokeWidth="7"
      />
      <path
        d="M128 26 L211 52 V124 C211 174 174 211 128 227 C82 211 45 174 45 124 V52 L128 26 Z"
        fill="#1B4332"
      />
      <path
        d="M128 35 L202 58 V124 C202 167 169 201 128 216 C87 201 54 167 54 124 V58 L128 35 Z"
        stroke="#C59B43"
        strokeOpacity="0.6"
        strokeWidth="2.5"
        fill="none"
      />
      {/* Open Book */}
      <path
        d="M128 96 C113 88 92 86 74 92 V149 C92 143 113 145 128 153 C143 145 164 143 182 149 V92 C164 86 143 88 128 96 Z"
        fill="#F7F4EC"
        stroke="#C59B43"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <line x1="128" y1="96" x2="128" y2="153" stroke="#C59B43" strokeWidth="3.2" />
      <line x1="86" y1="107" x2="117" y2="110" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="86" y1="120" x2="117" y2="123" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="86" y1="133" x2="114" y2="136" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="139" y1="110" x2="170" y2="107" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="139" y1="123" x2="170" y2="120" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="142" y1="136" x2="170" y2="133" stroke="#1B4332" strokeOpacity="0.38" strokeWidth="2.6" strokeLinecap="round" />
      {/* Guiding Academic Star */}
      <polygon
        points="128,48 133,62 148,62 136,70 140,84 128,76 116,84 120,70 108,62 123,62"
        fill="#C59B43"
      />
      {/* Monogram */}
      <text
        x="128"
        y="192"
        textAnchor="middle"
        fill="#F7F4EC"
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="700"
        fontSize="32"
        letterSpacing="3"
      >
        SK
      </text>
    </svg>
  );
};
