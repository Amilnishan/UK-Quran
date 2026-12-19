import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { TracingCanvas } from '../../components/learn-arabic/TracingCanvas';
import type { TracingMode } from '../../lib/tracing-strokes';

const VALID_MODES = new Set<TracingMode>(['plain', 'fathah', 'kesrah', 'dammah', 'sukoon']);

export function TracingPage() {
  const navigate = useNavigate();
  const { mode } = useParams<{ mode: string }>();
  const [searchParams] = useSearchParams();

  const normalizedMode = (mode === 'kasrah' ? 'kesrah' : mode ?? 'plain') as TracingMode;
  if (!VALID_MODES.has(normalizedMode)) {
    return <Navigate to="/learn-arabic" replace />;
  }

  const requested = Number.parseInt(searchParams.get('letter') ?? '0', 10);
  const initialIndex = Number.isInteger(requested) && requested >= 0 && requested < 28 ? requested : 0;

  const handleExit = () => {
    if (normalizedMode === 'plain') {
      navigate('/learn-arabic');
    } else {
      navigate(`/learn-arabic/level2/${normalizedMode}`);
    }
  };

  return (
    <TracingCanvas mode={normalizedMode} initialLetterIndex={initialIndex} onExit={handleExit} />
  );
}
