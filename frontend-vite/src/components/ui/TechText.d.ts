import type { CSSProperties, FC } from "react";

declare const TechText: FC<{
  text: string;
  /** Canvas font family; defaults to the container's computed font-family. */
  fontFamily?: string;
  fontWeight?: number;
  fontSize?: number;
  color?: string;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
  accentColor?: string;
  className?: string;
  style?: CSSProperties;
}>;

export default TechText;
