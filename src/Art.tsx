import { useLayoutEffect, useRef } from 'react'
import type { Layer } from './model'

function Palm({ x, y, scale, tilt }: { x: number; y: number; scale: number; tilt: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`} fill="#102d54">
      <path d="M-7 235Q45 93 0 0Q30 110 -28 235Z" />
      {[0, 42, 79, 130, 173, 206, 250].map((angle, i) => (
        <g key={angle} transform={`rotate(${angle}) scale(${i % 2 ? 0.84 : 1} ${i % 2 ? 1 : -1})`}>
          <path d="M0 0Q45 -68 132 -21Q93 -29 82 -22L94 -35L74 -21L59 -19L67 -31L48 -17L33 -13L37 -20L25 -11Z" />
        </g>
      ))}
    </g>
  )
}

function Coast({ fill }: { fill: string }) {
  return (
    <>
      <path fill="#6bbdf3" d="M542 317Q646 298 686 279L730 280L816 251L1050 261L1200 234V372H524Z" />
      <path
        fill="#2249a0"
        d="M514 353L611 329L688 315L704 300L797 285L839 242L853 201L890 156L943 143L965 161L1034 131L1099 135L1164 236L1200 297V395Z"
      />
      <path
        fill="#318452"
        d="M675 330L730 311L804 282L840 237L861 185L887 149L914 151L955 144L963 162L1009 137L1052 124L1109 120L1127 154L1145 161L1174 269L1200 276V362Z"
      />
      <path
        fill="#92c343"
        d="M765 300L846 237L861 183L886 146L920 146L957 137L964 160L1000 139L1041 127L1111 113L1127 156L1089 136L1050 176L1058 141L1001 165L981 210L972 184L940 225L935 158L877 236Z"
      />
      <path
        fill="#ffdc76"
        d="M851 209L883 143L916 140L955 132L937 148L888 154ZM990 144L1042 119L1112 108L1098 125L1054 128Z"
      />
      <path
        fill="#123967"
        d="M630 354L760 319L847 272L902 172L884 261L955 228L961 181L975 252L1045 157L1024 248L1092 142L1122 167L1136 263L1157 224L1200 306V362Z"
      />
      <path fill="#097770" d="M731 333L886 255L931 277L1057 230L1165 286L1200 274V355Z" />
      <path fill="#132e54" d="M605 346L812 316L884 330L978 284L1077 323L1174 310L1200 328V369Z" />
      <path
        fill="#fff9dd"
        d="M640 88Q662 61 718 65Q744 22 794 47Q824 31 842 56L913 60L961 75ZM974 5Q1015 -15 1035 1Q1062 -54 1113 -21Q1154 -42 1162 -8L1200 -14V18Z"
      />
      <path fill="#fef4cd" d="M485 357H1200V654H0V419Z" />
      <path fill="#104eae" d="M0 321L315 326L661 323L720 331L947 335L1200 326V654H0Z" />
      <path
        fill={fill}
        d="M0 374Q230 347 422 363L568 357L474 345L766 344L674 352L905 362L1036 401L1200 404V654H0Z"
      />
      <path
        fill="#76e1c7"
        d="M0 437Q255 391 526 417T968 417Q817 457 649 448Q435 434 422 472Q689 471 834 497T1200 525V654H0Z"
      />
      <path fill="#ffdb8b" d="M232 652Q491 504 795 528Q580 486 829 478Q1096 475 1200 423V654Z" />
      <path
        fill="#fdf7dc"
        d="M122 661Q450 475 694 519Q530 471 813 468Q1092 467 1200 410V438Q1099 480 813 485Q648 493 854 513L980 510Q882 554 693 543Q507 540 332 654Z"
      />
      <path fill="#ffaf45" d="M593 654Q712 592 851 582L776 607L1200 522V654Z" />
      <path
        fill="#fffadb"
        d="M17 390L273 365L183 381L423 374L352 389L214 392ZM309 425Q428 394 582 405L771 423L524 414ZM503 351L593 345L649 350ZM476 458L546 449L620 460ZM277 523Q430 481 546 511L421 497ZM705 373L790 364L886 378L796 373ZM503 570L598 558L643 566L589 568Z"
      />
      <g transform="translate(675 331)">
        <path fill="#fff7db" d="M-1 45L45 42L42 -25Z" />
        <path fill="#ff6329" d="M51 -7L53 42L86 39Z" />
        <path fill="#102952" d="M-4 52H94L78 65H14Z" />
        <path stroke="#122749" strokeWidth="4" d="M48 53V-32" />
      </g>
      <path
        fill="#162e50"
        d="M1200 269L1149 283L1068 291L1021 333L949 337L906 359L924 382L892 388L980 399L1013 422L1200 463Z"
      />
      <path
        fill="#4e9c47"
        d="M1200 272L1170 252L1097 265L1083 288L1049 280L987 326L950 332L1056 331L1117 317L1137 349L1200 361Z"
      />
      <g transform="translate(1044 184)">
        <path d="M-29 125L-15 5H15L29 125Z" fill="#fff3cb" />
        <path fill="#ff5c2c" d="M-19 39H19L23 74H-23ZM-27 99H27L30 123H-30Z" />
        <path
          fill="#132c52"
          d="M-24 5H24V15H-24ZM-13 2V-20H13V2H5V-13H-6V2ZM-3 59V46H4V59ZM-6 122V107Q0 99 6 107V122Z"
        />
        <path fill="#ff5529" d="M-21 -17L0 -34L21 -17Z" />
      </g>
      <path
        fill="#132d53"
        d="M0 443L62 432L110 451L151 469L224 477L279 541L327 556L291 572L362 604L395 656H0ZM1200 561L1112 541L1074 567L1012 582L942 654H1200Z"
      />
      <Palm x={45} y={364} scale={1.05} tilt={-18} />
      <Palm x={190} y={446} scale={0.84} tilt={13} />
      <g transform="translate(873 564) rotate(-12)">
        <path stroke="#162b54" strokeWidth="6" d="M0 -2V82" />
        <path fill="#ff5a30" d="M-91 7Q-70 -47 0 -45Q62 -42 91 7Z" />
        <path fill="#fff7d4" d="M-58 7Q-52 -30 0 -45Q-24 -26 -24 7H21Q15 -37 0 -45Q48 -34 58 7Z" />
      </g>
      {[0, 1].map((n) => (
        <g key={n} transform={n ? 'translate(1200,676) scale(-1 1)' : 'translate(0 673)'}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path
              key={i}
              transform={`translate(${i * 44 - 45} 35) rotate(${i * 17 - 47})`}
              fill={['#087372', '#1a995a', '#79ae34'][i % 3]}
              d="M0 0Q-60 -120 19 -206Q59 -87 0 0"
            />
          ))}
          <g fill="#ff7422">
            <circle cx="71" cy="-58" r="52" />
            <circle cx="148" cy="-34" r="47" />
            <circle cx="236" cy="-65" r="39" />
          </g>
          <path fill="#ffd453" d="M35 -78Q46 -103 74 -96Q45 -76 35 -78ZM210 -74Q218 -104 239 -92Z" />
          <path
            fill="#0b563e"
            d="M74 -108Q47 -161 1 -133Q32 -96 74 -108Q103 -147 136 -126Q119 -95 74 -108M230 -100Q254 -144 303 -128Q296 -88 230 -100"
          />
        </g>
      ))}
    </>
  )
}

function Caption({ l }: { l: Layer }) {
  const ref = useRef<SVGTextElement>(null)
  const x = l.align === 'start' ? 0 : l.align === 'middle' ? l.w / 2 : l.w
  const { w, h, size, font, weight, text, spacing, align } = l
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    function fit() {
      if (!el?.isConnected) return
      // getBBox는 요소 자체 변환 이전의 좌표를 반환합니다. 이전 축소율이 다음 측정에 누적되지 않습니다.
      const box = el.getBBox()
      const factor = Math.min(1, w / Math.max(1, box.width), h / Math.max(1, box.height))
      const dx = Math.max(-box.x * factor, Math.min(x * (1 - factor), w - (box.x + box.width) * factor))
      const dy = Math.max(-box.y * factor, Math.min(0, h - (box.y + box.height) * factor))
      el.setAttribute('transform', `translate(${dx} ${dy}) scale(${factor})`)
    }
    fit()
    document.fonts.addEventListener('loadingdone', fit)
    return () => document.fonts.removeEventListener('loadingdone', fit)
  }, [w, h, x, size, font, weight, text, spacing, align])
  return (
    <text
      ref={ref}
      fill={l.fill}
      textAnchor={l.align}
      fontFamily={l.font === 'sans' ? 'Pretendard, sans-serif' : 'Georgia, serif'}
      fontWeight={l.weight}
      fontSize={l.size}
      fontStyle={l.font === 'italic' ? 'italic' : 'normal'}
      letterSpacing={l.spacing}
      style={{ whiteSpace: 'pre' }}
    >
      {l.text.split('\n').map((line, i) => (
        <tspan key={`${i}-${line}`} x={x} y={l.size * (0.88 + i * 1.22)}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

export function Art({ l }: { l: Layer }) {
  if (l.kind === 'rect') return <rect width={l.w} height={l.h} fill={l.fill} rx={l.radius} />
  if (l.kind === 'ellipse')
    return <ellipse rx={l.w / 2} ry={l.h / 2} cx={l.w / 2} cy={l.h / 2} fill={l.fill} />
  if (l.kind === 'photo')
    return <image href={l.src} width={l.w} height={l.h} preserveAspectRatio="xMidYMid slice" />
  if (l.kind === 'text') return <Caption l={l} />
  return (
    <g
      transform={`scale(${l.w / (l.kind === 'coast' ? 1200 : 100)} ${l.h / (l.kind === 'coast' ? 654 : 100)})`}
      fill={l.fill}
    >
      {l.kind === 'coast' ? (
        <Coast fill={l.fill} />
      ) : l.kind === 'sun' ? (
        <circle r={50} cx={50} cy={50} />
      ) : l.kind === 'birds' ? (
        <path d="M2 12Q19 1 31 20Q43 -2 65 4Q43 12 31 32Q23 18 2 12M39 59Q52 53 66 65Q81 43 100 49Q78 57 68 79Q54 62 39 59" />
      ) : (
        <path d="M0 85Q37 -27 99 14L89 40Q44 20 0 99Z" />
      )}
    </g>
  )
}
