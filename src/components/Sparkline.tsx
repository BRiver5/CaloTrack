import { View } from "react-native";
import Svg, { Polyline, Rect } from "react-native-svg";

import { colors } from "../theme";

interface Props {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}

/** Simple line sparkline (e.g. for BPM). */
export function Sparkline({ data, width = 120, height = 44, color = colors.heart }: Props) {
  if (data.length < 2) {
    return <View style={{ width, height }} />;
  }
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const points = data
    .map((v, i) => `${i * stepX},${height - ((v - min) / range) * (height - 6) - 3}`)
    .join(" ");

  return (
    <Svg width={width} height={height}>
      <Polyline points={points} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Small bar sparkline (e.g. for exercise minutes). */
export function SparkBars({ data, width = 120, height = 44, color = colors.primary }: Props) {
  if (data.length === 0) return <View style={{ width, height }} />;
  const max = Math.max(...data, 1);
  const gap = 3;
  const barWidth = (width - gap * (data.length - 1)) / data.length;
  return (
    <Svg width={width} height={height}>
      {data.map((v, i) => {
        const h = Math.max(2, (v / max) * height);
        return (
          <Rect
            key={i}
            x={i * (barWidth + gap)}
            y={height - h}
            width={barWidth}
            height={h}
            rx={2}
            fill={color}
          />
        );
      })}
    </Svg>
  );
}
