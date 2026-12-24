export function Face({ n }: { n: number }) {
  const skin = ["#88452c", "#a95632", "#683426", "#99492c", "#743724"][n % 5],
    hair = "#211f26",
    shirt = ["#fca937", "#126760", "#465bb2", "#ec663b", "#754a90"][n % 5],
    woman = [1, 5, 6, 8, 10].includes(n);
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="face">
      <rect
        width="100"
        height="100"
        fill={["#ebe0ff", "#ffdfac", "#c1e6e6", "#fcd6cb", "#d9edcb"][n % 5]}
      />
      {woman && (
        <g fill={hair}>
          <circle cx="50" cy="41" r="32" />
          <circle cx={n % 2 ? 61 : 38} cy="19" r="16" />
          <rect x="18" y="40" width="64" height="44" rx="16" />
        </g>
      )}
      <path d="M5 104Q7 74 42 72H58Q93 74 95 104" fill={shirt} />
      <path d="M39 57v17q11 15 22 0V57" fill={skin} />
      <path d="M39 64l22-5v10l-22 7" opacity=".24" />
      <g fill={skin}>
        <ellipse cx="50" cy="44" rx="23" ry="26" />
        <circle cx="27" cy="47" r="6" />
        <circle cx="73" cy="47" r="6" />
      </g>
      <path
        d={
          woman
            ? "M25 44Q14 10 50 12Q84 12 75 43Q58 36 54 23Q45 38 25 44"
            : "M26 45Q17 10 50 12Q83 10 74 45L68 31Q51 35 32 30Z"
        }
        fill={hair}
      />
      {!woman && n % 2 === 0 && (
        <path d="M27 51Q50 74 73 51Q70 74 50 73Q30 71 27 51" fill={hair} />
      )}
      <g stroke={hair} strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M35 41q4-3 8-1m14 0q5-2 8 1M40 46v2m20-2v2" />
      </g>
      <path d="M50 46l-3 8h5" fill="none" stroke="#492522" />
      <path d="M42 57Q50 59 58 57Q50 69 42 57" fill="white" />
      {[2, 5, 8].includes(n) && (
        <path fill={shirt} d="M24 35Q25 8 50 9Q77 9 77 35L84 39H39Z" />
      )}
      {n % 3 === 0 && (
        <g stroke={hair} fill="none" strokeWidth="2">
          <circle cx="40" cy="47" r="9" />
          <circle cx="60" cy="47" r="9" />
        </g>
      )}
      <path
        d="M25 78l5 22M75 78l-5 22"
        stroke="white"
        opacity=".65"
        strokeWidth="7"
      />
    </svg>
  );
}
