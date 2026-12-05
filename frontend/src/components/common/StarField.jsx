export default function StarField() {
  return (
    <div className="auth-star-field" aria-hidden="true">
      {Array.from({ length: 28 }, (_, index) => (
        <i
          key={index}
          style={{
            left: `${(index * 37) % 100}%`,
            top: `${(index * 61) % 100}%`,
            opacity: 0.18 + ((index * 13) % 35) / 100,
          }}
        />
      ))}
    </div>
  );
}
