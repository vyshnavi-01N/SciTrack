import { useZxing } from "react-zxing";

export default function BarcodeScanner({ onScan, onError }) {
  const { ref } = useZxing({
    formats: ["retail_codes"],
    trySkew: true,
    constraints: {
      audio: false,
      video: {
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    },
    onDecodeResult(result) {
      const text = result.rawValue;
      if (text) {
        onScan(text);
      }
    },
    onDecodeError(err) {
      if (onError) onError(err);
    },
  });

  return (
    <video
      ref={ref}
      playsInline
      muted
      autoPlay
      className="scanner-view"
      style={{
        width: "100%",
        borderRadius: "10px",
        objectFit: "cover",
        display: "block",
      }}
    />
  );
}