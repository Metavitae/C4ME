// The director's two archival tasks (Romance CANON v3, Task 1 & 2) are
// explicitly NOT quest rows — pre-written story assets shown identically
// to every player, not player submissions. Kept as local static content
// rather than a DB table since there's nothing here to submit, review, or
// query — see "C4ME — Direct Instructions for CC v27" and the Companion-POV
// CANON v3 content file for the source text.

export interface ArchivalBeat {
  id: string;
  title: string;
  message: string;
  image: number; // require() result
}

export const ARCHIVAL_BEATS: ArchivalBeat[] = [
  {
    id: "director-archival-1",
    title: "The Photograph He Almost Didn't Send",
    message:
      "I found this going through a box I've avoided for longer than I'll admit. I'm sending it before I can talk myself out of it. It costs me something to send this — I need you to know that, not so you'll feel sorry for me, just so you understand what it means that I did it anyway.",
    image: require("../../assets/archival/beach.jpg"),
  },
  {
    id: "director-archival-2",
    title: "What the Cat Knew",
    message:
      "There was a cat. There's always been a cat, in every version of a life I can remember having. I don't have this one anymore. I have a photo of her, and I'm not sure that's better than nothing, but it's what I've got, so it's what I'm giving you.",
    image: require("../../assets/archival/orange-cat.jpg"),
  },
];
