import React from 'react';
import styled from 'styled-components';

const ErrorContainer = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #fef3c7 0%, #fecaca 100%);
  padding: 20px;
`;

const ErrorCard = styled.div`
  background: white;
  border-radius: 16px;
  padding: 40px;
  max-width: 600px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  text-align: center;
`;

const ErrorIcon = styled.div`
  font-size: 64px;
  margin-bottom: 20px;
`;

const ErrorTitle = styled.h1`
  font-size: 24px;
  font-weight: 800;
  color: #dc2626;
  margin-bottom: 12px;
`;

const ErrorMessage = styled.p`
  font-size: 16px;
  color: #64748b;
  margin-bottom: 24px;
  line-height: 1.6;
`;

const ErrorDetails = styled.details`
  text-align: left;
  margin-top: 20px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #475569;
  max-height: 200px;
  overflow-y: auto;
`;

const ReloadButton = styled.button`
  background: linear-gradient(135deg, #bef264 0%, #86efac 50%, #34d399 100%);
  color: #14532d;
  border: none;
  padding: 12px 32px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 6px 16px rgba(34,197,94,0.28);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(34,197,94,0.35);
  }

  &:active {
    transform: translateY(0);
  }
`;

/**
 * ErrorBoundary - React error boundary component
 * Catches JavaScript errors anywhere in the child component tree and displays a fallback UI
 */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null
        };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // Log error details
        console.error('ErrorBoundary caught an error:', error, errorInfo);

        // Update state with error details
        this.setState({
            error,
            errorInfo
        });

        // You can also log the error to an error reporting service here
        // Example: logErrorToService(error, errorInfo);
    }

    handleReload = () => {
        // Reset error state and reload the page
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null
        });
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            // Render fallback UI
            return (
                <ErrorContainer>
                    <ErrorCard>
                        <ErrorIcon>⚠️</ErrorIcon>
                        <ErrorTitle>Oops! Something went wrong</ErrorTitle>
                        <ErrorMessage>
                            We're sorry for the inconvenience. An unexpected error occurred while rendering this page.
                            Please try reloading the page. If the problem persists, contact support.
                        </ErrorMessage>

                        <ReloadButton onClick={this.handleReload}>
                            Reload Page
                        </ReloadButton>

                        {/* Show error details in development */}
                        {process.env.NODE_ENV === 'development' && this.state.error && (
                            <ErrorDetails>
                                <summary style={{ cursor: 'pointer', fontWeight: 'bold', marginBottom: '8px' }}>
                                    Error Details (Development Only)
                                </summary>
                                <div>
                                    <strong>Error:</strong> {this.state.error.toString()}
                                </div>
                                {this.state.errorInfo && (
                                    <div style={{ marginTop: '12px' }}>
                                        <strong>Component Stack:</strong>
                                        <pre style={{ whiteSpace: 'pre-wrap', marginTop: '8px' }}>
                                            {this.state.errorInfo.componentStack}
                                        </pre>
                                    </div>
                                )}
                            </ErrorDetails>
                        )}
                    </ErrorCard>
                </ErrorContainer>
            );
        }

        // Render children normally if no error
        return this.props.children;
    }
}

export default ErrorBoundary;
