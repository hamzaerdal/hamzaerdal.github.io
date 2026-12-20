function formatJson(input, compact = false, english = true) {
  try {
    return JSON.stringify(JSON.parse(input.trim()), null, compact ? 0 : 2);
  } catch (error) {
    throw Error(
      (english ? "Invalid JSON. " : "Geçersiz JSON. ") + error.message,
    );
  }
}

function convertTimestamp(input, now = false, english = true) {
  const seconds = now ? String(Math.floor(Date.now() / 1000)) : input.trim();
  if (!/^-?\d{1,11}$/.test(seconds))
    throw Error(
      english
        ? "Enter whole seconds, not milliseconds."
        : "Unix zamanını saniye cinsinden tam sayı olarak girin.",
    );
  const instant = new Date(Number(seconds) * 1000);
  const local = instant.toLocaleString(english ? "en-GB" : "tr-TR", {
    timeZone: "Europe/Istanbul",
  });
  return (
    "UTC · " +
    instant.toISOString() +
    "\n" +
    (english ? "Istanbul" : "Türkiye") +
    " · " +
    local
  );
}

function closestPair(input, unused = false, english = true) {
  const lines = input.trim().split(/\r?\n/);
  if (lines.length < 2 || lines.length > 500)
    throw Error(
      english ? "Enter 2 to 500 points." : "2 ile 500 arasında nokta girin.",
    );
  const points = lines.map((line, index) => {
    const pair = line.split(",").map((value) => value.trim());
    if (
      pair.length !== 2 ||
      pair.some(
        (value) =>
          !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(value) ||
          Math.abs(Number(value)) > 1e12,
      )
    )
      throw Error(
        (english ? "Invalid x,y pair on line " : "Geçersiz x,y çifti. Satır ") +
          (index + 1),
      );
    return pair.map(Number);
  });
  let minimum = Infinity,
    pair;
  for (let first = 0; first < points.length; first++) {
    for (let second = first + 1; second < points.length; second++) {
      const distance = Math.hypot(
        points[first][0] - points[second][0],
        points[first][1] - points[second][1],
      );
      if (distance < minimum) {
        minimum = distance;
        pair = [first + 1, second + 1];
      }
    }
  }
  return (
    (english ? "Closest rows · " : "En yakın satırlar · ") +
    pair.join(english ? " and " : " ve ") +
    (english ? "\nDistance · " : "\nMesafe · ") +
    minimum.toLocaleString(english ? "en-US" : "tr-TR", {
      maximumSignificantDigits: 12,
    })
  );
}

export const toolSource = {
  json: ["formatJson.js", formatJson],
  zaman: ["convertTimestamp.js", convertTimestamp],
  mesafe: ["closestPair.js", closestPair],
};
