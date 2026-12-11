type LoadingProps = { text?: string }
type ErrorProps = { message: string; onRetry?: () => void }

export const Loading = ({ text = 'Carregando…' }: LoadingProps) => (
    <p className="status status-loading" role="status">{text}</p>
)

export const ErrorMessage = ({ message, onRetry }: ErrorProps) => (
    <div className="status status-error" role="alert">
        <span>{message}</span>
        {onRetry && (
            <button type="button" className="button button-secondary" onClick={onRetry}>
                Tentar de novo
            </button>
        )}
    </div>
)
