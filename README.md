# Artificial life project

[Explore the interactive site](https://skydayrainy.github.io/Artificial_life_project/) · [Replay an NKp search](https://skydayrainy.github.io/Artificial_life_project/results_dashboard.html#explorer) · [Robot demonstration](https://skydayrainy.github.io/Artificial_life_project/feedback.html#robot) · [Saved figures](https://skydayrainy.github.io/Artificial_life_project/feedback.html#plots)

When an evolutionary search revisits a genotype at unchanged fitness, is a larger mutation more likely to help?

* **NKp** compares offline predictions with finite-horizon escape probabilities at saved checkpoints.
* **MAX-3SAT** follows paired searches on SATLIB benchmarks and distinguishes an early change in search path from a final improvement.
* **Sandbox** illustrates feedback with a separate Braitenberg vehicle demonstration. The traces use Chris Johnson’s Sandbox Lab 1, version 1.4.1.

The site is an AI-assisted educational visualisation. It contains selected replay data and summary statistics. Interacting with the views does not collect new experimental evidence. Files selected in the CSV inspector are read locally.

In the robot replay, pause and switch settings to compare the same instant. **Reset** returns to time zero. The five saved figures come from a separate run and keep the original numbering (1, 2, 4, 5 and 6).

Open `index.html` in a modern browser to explore the site offline. The published site uses relative paths and has no build step.
