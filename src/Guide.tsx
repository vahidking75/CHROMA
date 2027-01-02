import { CircleDashed, Move, Music2, Pointer } from "lucide-react";
import { families } from "./genome";
import type { Config } from "./model";
import { thumb } from "./Discovery";
const moves = [
  [
    "Release air bubbles into the current.",
    "Stir the pigment in the direction of your stroke.",
    "Twist a vortex around the inside of the loop.",
  ],
  [
    "Hold to open the space between the arches.",
    "Steer the horizon. Try a long diagonal sweep.",
    "Bank the camera around the skyline.",
  ],
  [
    "Plant a bloom and attract the moths.",
    "Bend the canopy and scatter smaller flowers.",
    "Send the lead moth into an orbit.",
  ],
  [
    "Call a smaller companion out of the main body.",
    "Pull strands or guide the bell across the water.",
    "Wind the filaments into a spiral.",
  ],
  [
    "Place a pigment wash. Hold for a spreading edge.",
    "Paint a trail and steer the angle of the brush.",
    "Stamp a rosette of overlapping marks.",
  ],
  [
    "Bring the moon to your hand. Tap a bird to lift its wings.",
    "Conduct the performers from left to right.",
    "Spin the moon or wind up the birds’ gears.",
  ],
  [
    "Hold to separate the sculpture into individual plates.",
    "Drag vertically to fold or sideways to turn.",
    "Twist the hinges through a full wave.",
  ],
  [
    "Seed a cell from its closest neighbor. Hold to start a colony.",
    "Scatter nearby cells with a sweeping stroke.",
    "Set an orbit and draw cells into the current.",
  ],
  [
    "Tap near a dancer to cue a flourish. Hold for raised arms.",
    "Sweep up for higher arms, sideways to lead the turn.",
    "Cue a four-count turn. The outside dancers follow.",
  ],
  [
    "Tap to grow a mushroom.",
    "Bend the caps toward your hand.",
    "Twist the gills into a whirl.",
  ],
  [
    "Tap to open a portal.",
    "Move the vanishing point.",
    "Send the portal spinning.",
  ],
  [
    "Tap to release a thought.",
    "Lift the constellation above the figure.",
    "Turn the inner halo.",
  ],
  [
    "Tap to summon a companion.",
    "Lead the current with your hand.",
    "Spin the school in an eddy.",
  ],
  [
    "Tap to plant a new organism.",
    "Change the tilt of the wings or branches.",
    "Wind the body around its axis.",
  ],
  [
    "Hold to lift the city.",
    "Shift gravity and slide the tiers.",
    "Rotate the structure.",
  ],
  [
    "Paint a stroke with each finger.",
    "Vary direction to fold the paint.",
    "Lay down a spiral of color.",
  ],
];
const extra = [
  [
    "Pin the veil to your fingertip.",
    "Pull the woven strands up or down.",
    "Knot the strands around your loop.",
  ],
  [
    "Launch a lantern. Hold to lift the fleet.",
    "Trail floating lights across the harbor.",
    "Spiral the lanterns above the boat.",
  ],
  [
    "Plant a new sunflower.",
    "Brush the stalks to bend them with the wind.",
    "Turn the petal layers in opposite directions.",
  ],
  [
    "Hold to draw out the solar flares.",
    "Shift the dark center of the corona.",
    "Tilt the disk and swing the currents around it.",
  ],
  [
    "Plant a pine along the ridge.",
    "Guide the flock across the print.",
    "Gather the birds into a circling formation.",
  ],
  [
    "Hold to lift the kites.",
    "Tug the nearest kite, then change direction.",
    "Make the kites bank and loop together.",
  ],
  [
    "Hold to extend the glass points.",
    "Move the vanishing point of the vault.",
    "Turn the layers of glass at different speeds.",
  ],
  [
    "Hold to tighten the shoal.",
    "Lead the fish toward your finger.",
    "Swirl the school around the center of the loop.",
  ],
];
export function guide(c: Config) {
  if (c.style === 3 && c.scene !== 8)
    return (
      {
        0: [
          "Release a pearl into the current.",
          "Pull a fold in the iridescent film.",
          "Wind up the glass and let it unwind.",
        ],
        2: [
          "Plant a fruit tree on the shore.",
          "Bend the crown toward your hand.",
          "Wake another tree and twist the branches.",
        ],
        4: [
          "Light a star that keeps moving with the song.",
          "Paint with two fingers for separate trails.",
          "Paint a new star inside your loop.",
        ],
        6: [
          "Open the ribs of the cathedral.",
          "Steer through the vaulted passage.",
          "Twist the arches around the light.",
        ],
      } as Record<number, string[]>
    )[c.scene];
  const copy = c.style === 2 && c.scene < 8 ? extra[c.scene] : moves[c.scene];
  if (c.scene === 8 && (c.safe || c.reduced))
    return [
      ...copy.slice(0, 2),
      "Full turns are disabled by the motion settings.",
    ];
  return copy;
}
export function Guide({ c }: { c: Config }) {
  const tips = guide(c);
  return (
    <div className="playGuide">
      <div className="guideHero">
        <img src={thumb(c.scene, c.style)} alt="" />
        <span>
          {families[c.scene].name}
          <strong>{families[c.scene].styles[c.style]}</strong>
        </span>
      </div>
      {(
        [
          [Pointer, "Tap or hold"],
          [Move, "Drag"],
          [CircleDashed, "Draw a circle"],
        ] as const
      ).map(([Icon, label], i) => (
        <section key={String(label)}>
          <Icon />
          <div>
            <b>{String(label)}</b>
            <p>{tips[i]}</p>
          </div>
        </section>
      ))}
      <section>
        <Music2 />
        <div>
          <b>Play with the rhythm</b>
          <p>
            Tap on a beat for a stronger accent. Rising passages add echoes, and
            quiet ones soften your touch. Two fingers pan, rotate and zoom. In
            the painter they draw independently. Change this in Creative
            controls.
          </p>
        </div>
      </section>
      {!c.touch && (
        <p>
          Touch is off. Raise Touch strength in Creative controls to interact.
        </p>
      )}
    </div>
  );
}
