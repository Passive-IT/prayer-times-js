interface Props {
  bearing: number;
}

export function QiblaCompass({ bearing }: Props) {
  return (
    <div class="qibla-compass">
      <h2>Qibla Direction</h2>
      <div class="compass">
        <div class="compass-ring">
          <span class="compass-n">N</span>
          <span class="compass-e">E</span>
          <span class="compass-s">S</span>
          <span class="compass-w">W</span>
          <div
            class="compass-needle"
            style={{ transform: `rotate(${bearing}deg)` }}
          >
            <div class="needle-tip" />
          </div>
        </div>
      </div>
      <p class="qibla-degrees">{bearing.toFixed(1)}&deg; from North</p>
    </div>
  );
}
