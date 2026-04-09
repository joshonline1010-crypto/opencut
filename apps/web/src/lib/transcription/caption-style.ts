import { upsertElementKeyframe } from "@/lib/animation";
import type { ElementAnimations } from "@/lib/animation/types";
import type { TCanvasSize } from "@/lib/project/types";
import { DEFAULTS } from "@/lib/timeline/defaults";
import type { CreateTextElement } from "@/lib/timeline/types";
import type { CaptionChunk } from "@/lib/transcription/types";

/**
 * Visual styling for generated captions. Tuned to look like CapCut's default
 * "Basic" caption: bold white Inter text on a dim rounded pill, sitting in
 * the lower third with a small entry pop and a soft exit fade.
 */
export const CAPTION_STYLE = {
	fontFamily: "Inter",
	fontSize: 7,
	fontWeight: "bold" as const,
	fontStyle: "normal" as const,
	color: "#FFFFFF",
	textAlign: "center" as const,
	letterSpacing: 0.5,
	lineHeight: 1.15,
	background: {
		enabled: true,
		color: "rgba(0, 0, 0, 0.55)",
		cornerRadius: 50,
		paddingX: 34,
		paddingY: 18,
		offsetX: 0,
		offsetY: 0,
	},
	/**
	 * Fraction of the canvas height, measured from the vertical centre, at
	 * which to place the caption. Positive moves down. 0.32 gives roughly
	 * the lower-third position typical of social-media captions.
	 */
	bottomOffsetRatio: 0.32,
	/** Entry pop-in duration in seconds. */
	entryDuration: 0.14,
	/** Entry start scale — below 1 so text appears to pop out. */
	entryStartScale: 0.72,
	/** Exit fade duration in seconds. */
	exitDuration: 0.1,
} as const;

/**
 * Build an `ElementAnimations` bundle that fades + pops the caption in at the
 * start of its local timeline and fades it out at the end. Times are relative
 * to the element's own start time, clamped to the chunk's duration so very
 * short captions still animate without keyframes overlapping.
 */
function buildCaptionAnimations({
	duration,
}: {
	duration: number;
}): ElementAnimations | undefined {
	const entryDuration = Math.min(CAPTION_STYLE.entryDuration, duration * 0.4);
	const exitStart = Math.max(
		entryDuration,
		duration - Math.min(CAPTION_STYLE.exitDuration, duration * 0.4),
	);

	let animations: ElementAnimations | undefined;

	// Opacity: 0 -> 1 (pop in), hold, -> 0 (fade out)
	animations = upsertElementKeyframe({
		animations,
		propertyPath: "opacity",
		time: 0,
		value: 0,
		interpolation: "linear",
	});
	animations = upsertElementKeyframe({
		animations,
		propertyPath: "opacity",
		time: entryDuration,
		value: 1,
		interpolation: "linear",
	});
	animations = upsertElementKeyframe({
		animations,
		propertyPath: "opacity",
		time: exitStart,
		value: 1,
		interpolation: "linear",
	});
	animations = upsertElementKeyframe({
		animations,
		propertyPath: "opacity",
		time: duration,
		value: 0,
		interpolation: "linear",
	});

	// Scale pop-in on both axes
	for (const path of ["transform.scaleX", "transform.scaleY"] as const) {
		animations = upsertElementKeyframe({
			animations,
			propertyPath: path,
			time: 0,
			value: CAPTION_STYLE.entryStartScale,
			interpolation: "bezier",
		});
		animations = upsertElementKeyframe({
			animations,
			propertyPath: path,
			time: entryDuration,
			value: 1,
			interpolation: "linear",
		});
	}

	return animations;
}

/**
 * Build a fully-styled caption text element, including position in the
 * lower third of the canvas and an entry/exit animation bundle.
 */
export function buildStyledCaptionElement({
	caption,
	index,
	canvasSize,
}: {
	caption: CaptionChunk;
	index: number;
	canvasSize: TCanvasSize;
}): CreateTextElement {
	const base = DEFAULTS.text.element;
	const yOffset = canvasSize.height * CAPTION_STYLE.bottomOffsetRatio;

	const element: CreateTextElement = {
		...base,
		name: `Caption ${index + 1}`,
		content: caption.text,
		startTime: caption.startTime,
		duration: caption.duration,
		fontFamily: CAPTION_STYLE.fontFamily,
		fontSize: CAPTION_STYLE.fontSize,
		fontWeight: CAPTION_STYLE.fontWeight,
		fontStyle: CAPTION_STYLE.fontStyle,
		color: CAPTION_STYLE.color,
		textAlign: CAPTION_STYLE.textAlign,
		letterSpacing: CAPTION_STYLE.letterSpacing,
		lineHeight: CAPTION_STYLE.lineHeight,
		background: { ...CAPTION_STYLE.background },
		transform: {
			...base.transform,
			position: { x: 0, y: yOffset },
		},
		animations: buildCaptionAnimations({ duration: caption.duration }),
	};

	return element;
}
