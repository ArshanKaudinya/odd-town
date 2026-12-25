/** What each of the 24 voices has to say to whatever somebody can press. */
export interface Answers {
  readonly hello: readonly string[];
  /** To "should I do it?", so any of these has to do for a yes or a no. */ readonly advice: readonly string[];
  readonly trouble: readonly string[];
  /** To somebody who brings news, and to somebody who asks for some. */ readonly hearsNews: readonly string[]; readonly hasNews: readonly string[];
  readonly joke: readonly string[]; readonly compliment: readonly string[]; readonly tease: readonly string[];
  /** `{want}` is what they want, for the voices that anybody can have. */ readonly want: readonly string[];
  readonly food: readonly string[]; readonly weather: readonly string[];
  /** About whatever story the town is in, without saying which. */ readonly story: readonly string[];
  /** What they think of whoever asks: well, nothing yet, or not much. */ readonly fond: readonly string[]; readonly undecided: readonly string[]; readonly cool: readonly string[];
  readonly goodbye: readonly string[];
}
