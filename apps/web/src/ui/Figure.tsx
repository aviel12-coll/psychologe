import type { Pose } from '@therapy-sim/engine';

/**
 * The patient, drawn.
 *
 * Seven layers of flat SVG over a chair, positioned by a `Pose` the engine
 * computed. It replaces nothing: the sentences from `readSignals` stay on
 * the screen underneath it, and they are still the accessible channel.
 *
 * ## Why this is a drawing and `Presence` is a letter
 *
 * `Presence.tsx` argues against inventing a face, and the argument holds.
 * What it is against is a *likeness*: a photograph, an illustrated portrait
 * or a generated one is a picture of a human being standing in for someone
 * who does not exist, and a wrong claim about what Yigal looks like is
 * worse than no claim. Nothing here makes that claim, by construction:
 *
 *  - The posture carries the information. The face gets three strokes, a
 *    brow, an eye line and a mouth, and nothing else. No nose, no pupils,
 *    no cheeks, no lines around the eyes.
 *  - Flat. One fill, one stroke weight, no shading, no gradient, no
 *    texture. Nobody can mistake it for a rendering of a person.
 *  - The colours are `--muted`, `--faint` and `--line-strong` from
 *    `packages/design`. There is no skin tone and no hair colour, because
 *    the moment you pick a realistic one you are back to claiming how he
 *    looks.
 *  - One figure, inside the session only. The case list keeps `Presence`:
 *    a list of eight faces is a gallery of people who do not exist, while
 *    one room with one figure in it is a scene.
 *
 * ## aria-hidden
 *
 * Deliberately. Every state this figure is in is already a sentence in the
 * panel below it, written in Hebrew with the patient's own grammatical
 * gender, and that panel is the better reading of the two. Labelling the
 * figure as well would say the same thing twice in a worse register, which
 * is the same reasoning `Presence` gives for hiding its letter.
 *
 * ## The breath
 *
 * The one animation, a slow scale on the chest, and it is off under
 * `prefers-reduced-motion`. Everything else moves only when the pose
 * changes, which is why `samePose` exists: a figure that twitches on a turn
 * where nothing shifted is telling the player that something did.
 */
export function Figure({ pose }: { pose: Pose }) {
  return (
    <svg
      className="figure"
      viewBox="0 0 200 260"
      aria-hidden="true"
      focusable="false"
      data-posture={pose.posture}
      data-gaze={pose.gaze}
      data-breath={pose.breath}
      data-hands={pose.hands}
      data-brow={pose.brow}
      data-mouth={pose.mouth}
    >
      {/*
        The room: a floor and a chair, seen from the side the therapist sits
        on. Furniture, not a layer of the person: it never moves, and it is
        what makes a posture legible, because "on the edge of the chair"
        needs an edge to be on.

        Three quarters rather than head on, because a seated figure drawn
        from the front is a standing figure with a box around it. The lap
        has to go somewhere, and here it goes towards the player.
      */}
      <g className="fig-chair">
        <path d="M 28 248 L 176 248" />
        <path d="M 148 192 L 148 108" />
        <path d="M 150 196 L 150 246" />
        <path d="M 78 196 L 152 196" />
        <path d="M 80 196 L 80 246" />
      </g>

      <g className="fig-body">
        {/*
          Both legs, and they are drawn before the torso on purpose.

          A thigh runs back to the hip, and the hip is behind the body from
          here, so the torso's fill has to be the thing that ends it. Drawn
          after the torso instead, the rear end of each thigh stands clear
          of the body the moment he leans forward and reads as a flap of
          something hanging off him. Found by looking at it.

          `fig-legs` is also what keeps them planted: the group takes back
          the rotation the body applies, because a person leaning forward in
          a chair leaves their feet where they were, and a figure whose feet
          swing with their shoulders reads as a chair tipping over.
        */}
        <g className="fig-legs">
          {/* far */}
          <path className="fig-solid" d="M 124 176 L 96 184 L 100 196 L 128 192 Z" />
          <path className="fig-solid" d="M 96 186 L 100 242 L 110 242 L 106 186 Z" />
          {/* near: thigh along the seat, shin down to the floor. This is the
              shape that says he is sitting. */}
          <path
            className="fig-solid"
            d="M 128 172 L 82 178 Q 72 180 72 192 L 90 194 Q 90 186 96 185 L 132 190 Z"
          />
          <path className="fig-solid" d="M 72 192 L 74 244 L 90 244 L 90 193 Z" />
          <path className="fig-foot" d="M 64 246 L 94 246" />
        </g>

        {/* Torso, and the only thing that breathes. Its transform origin is
            the seat, so the chest rises and the hips do not. */}
        <g className="fig-breath">
          <path
            className="fig-torso"
            d="M 98 192 L 96 140 Q 96 116 114 112 Q 134 114 136 140 L 138 192 Z"
          />
        </g>

        {/* Arms outside the torso, elbows clear of it, drawn after it so
            they read as in front of the body rather than inside it. The
            hand comes to rest on the thigh. */}
        <path className="fig-arm" d="M 102 126 C 88 150, 86 170, 96 180" />
        <path className="fig-arm" d="M 132 128 C 136 154, 126 174, 112 180" />

        <g className="fig-hands">
          <circle className="fig-hand" cx="95" cy="183" r="7" />
          <circle className="fig-hand" cx="111" cy="183" r="7" />
        </g>

        {/* The coat, when it is still on: an outline a size larger than the
            torso, which is what a coat looks like from across a room. */}
        {pose.coat && (
          <path
            className="fig-coat"
            d="M 90 192 L 88 138 Q 88 108 114 103 Q 140 108 142 138 L 144 192"
          />
        )}

        <g className="fig-head">
          <path className="fig-neck" d="M 106 94 L 106 116 L 120 116 L 120 94 Z" />
          <ellipse className="fig-skull" cx="108" cy="72" rx="24" ry="27" />
          {/* Hair as a shape over the crown, not strands. A silhouette is a
              haircut; strands are a description of somebody. The mass sits
              towards the back of the head, which is the other thing that
              says which way he is facing. */}
          <path
            className="fig-hair"
            d="M 86 66 Q 86 43 109 43 Q 132 43 132 71 Q 128 54 112 52 Q 94 52 86 66 Z"
          />

          {/* The face, on the side he is turned towards. Three strokes and
              no fourth: see the header. */}
          <g className="fig-brow">
            <path d="M 90 67 L 99 66" />
            <path d="M 107 66 L 116 67" />
          </g>

          <g className="fig-eyes">
            <path d="M 91 79 L 98 79" />
            <path d="M 108 79 L 115 79" />
          </g>

          <g className="fig-mouth">
            {pose.mouth === 'open' ? (
              <ellipse cx="102" cy="91" rx="6" ry="4" />
            ) : (
              <path d={pose.mouth === 'clipped' ? 'M 97 91 L 108 91' : 'M 95 91 L 110 91'} />
            )}
          </g>
        </g>
      </g>
    </svg>
  );
}
