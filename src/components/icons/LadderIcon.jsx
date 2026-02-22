export default function LadderIcon({ size = 24, className = "" }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M8 3v18" />
            <path d="M16 3v18" />
            <path d="M8 14h8" />
            <path d="M8 10h8" />
            <path d="M8 6h8" />
            <path d="M8 18h8" />
        </svg>
    );
}
