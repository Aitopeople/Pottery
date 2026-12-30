import { useId } from "react";

// Original still lifes for the three example workshops. No remote image requests.
export function Ceramics({ index }: { index: number }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const [wall, floor, body, edge, light, ink] = [
    ["#c9d9fa", "#a9c0ee", "#2850b9", "#142e78", "#577cef", "#fff5e5"],
    ["#edd5be", "#ddb799", "#e98b54", "#873619", "#ffb574", "#71301e"],
    ["#bcded3", "#9cc6b8", "#247d6b", "#073f39", "#50a593", "#e6efcf"],
  ][index];
  const fill = "url(#" + id + "glaze)";
  return (
    <svg className="art" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id + "glaze"} x1="0" y1="0" x2="1" y2=".25">
          <stop stopColor={edge} />
          <stop offset=".19" stopColor={body} />
          <stop offset=".42" stopColor={light} />
          <stop offset=".76" stopColor={body} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
        <linearGradient id={id + "sun"} x2=".8" y2=".65">
          <stop stopColor="#fff" stopOpacity=".56" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill={wall} d="M0 0h360v230H0z" />
      <path fill={floor} d="M0 154l360-14v90H0z" />
      <path fill={"url(#" + id + "sun)"} d="M0 0h306L50 230H0z" />
      <path fill="white" opacity=".23" d="M0 0h158L0 147z" />
      <ellipse cx="209" cy="179" rx="109" ry="12" fill={edge} opacity=".19" />
      {index === 0 && (
        <g>
          <path d="M226 90C298 50 289 164 224 143" stroke={edge} strokeWidth="19" fill="none" />
          <path d="M226 88C296 53 285 158 224 140" stroke={body} strokeWidth="13" fill="none" />
          <path fill={fill} d="M101 68 Q98 139 115 171 C127 191 209 192 222 171 Q238 138 235 68Z" />
          <ellipse cx="168" cy="68" rx="67" ry="17" fill={ink} />
          <ellipse cx="168" cy="69" rx="62" ry="13" fill={edge} />
          <path
            d="M112 112 Q168 134 226 112 M113 121 Q170 143 225 121"
            fill="none"
            stroke={ink}
            strokeWidth="4"
            opacity=".88"
          />
        </g>
      )}
      {index === 1 && (
        <g>
          <path d="M95 111 Q110 188 181 183 Q252 186 267 111" fill={fill} />
          <ellipse cx="181" cy="111" rx="86" ry="24" fill={ink} />
          <path d="M85 86 Q103 162 179 155 Q248 159 270 86" fill={fill} />
          <ellipse cx="177" cy="86" rx="93" ry="26" fill="#fcdaab" />
          <ellipse cx="177" cy="86" rx="85" ry="20" fill={body} />
          <ellipse cx="177" cy="91" rx="68" ry="14" fill={edge} opacity=".6" />
        </g>
      )}
      {index === 2 && (
        <g>
          <path
            fill={fill}
            d="M147 40L147 64C146 83 114 92 114 123Q111 171 139 182Q177 190 204 182Q230 173 228 123C228 86 198 87 197 64L197 40Z"
          />
          <ellipse cx="172" cy="40" rx="25" ry="7" fill={light} />
          <ellipse cx="172" cy="40" rx="19" ry="4" fill={edge} />
          <path
            d="M115 123Q170 146 227 123M116 134Q170 156 226 134"
            fill="none"
            stroke={ink}
            strokeWidth="5"
          />
          <path
            d="M217 172L315 75M259 130Q258 100 304 53M246 146Q290 135 314 105"
            fill="none"
            stroke="#49644c"
            strokeWidth="3"
          />
          <g fill="#4b775a">
            <ellipse cx="291" cy="69" rx="9" ry="29" transform="rotate(34 291 69)" />
            <ellipse cx="301" cy="118" rx="10" ry="25" transform="rotate(49 301 118)" />
          </g>
        </g>
      )}
    </svg>
  );
}
