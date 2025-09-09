import { observer } from 'mobx-react';
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import styled from 'styled-components';
import { OperationModel } from '../../services/models';
import { DynamicForm } from './DynamicForm';
import { ResponseViewer } from './ResponseViewer';

export interface TryModalProps {
  operation: OperationModel;
  isOpen: boolean;
  onClose: () => void;
}

export const TryModal: React.FC<TryModalProps> = observer(({ operation, isOpen, onClose }) => {
  const [_formData, setFormData] = React.useState<any>({});
  const [response, setResponse] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const modalRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;

    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEscKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscKey);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildUrl = (path: string, pathParams: Record<string, string>) => {
    let url = path;
    Object.entries(pathParams).forEach(([key, value]) => {
      url = url.replace(`{${key}}`, encodeURIComponent(value));
    });
    if (!url.startsWith('http')) {
      url = `${window.location.origin}${url}`;
    }
    return url;
  };

  const executeRequest = async (operation: OperationModel, formData: any) => {
    const { httpVerb, path, servers } = operation;
    const baseUrl = servers?.[0]?.url || window.location.origin;
    let url = `${baseUrl}${path}`;
    url = buildUrl(url, formData.pathParams || {});

    if (formData.queryParams && Object.keys(formData.queryParams).length > 0) {
      url += `?${new URLSearchParams(formData.queryParams).toString()}`;
    }

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...formData.headers,
    };

    const requestOptions: RequestInit = {
      method: httpVerb.toUpperCase(),
      headers,
    };

    if (httpVerb.toLowerCase() !== 'get' && formData.body) {
      requestOptions.body = JSON.stringify(formData.body);
    }

    try {
      const response = await fetch(url, requestOptions);
      const contentType = response.headers.get('content-type');

      const responseData = contentType?.includes('application/json')
        ? await response.json()
        : await response.text();

      return {
        status: response.status,
        statusText: response.statusText,
        data: responseData,
        url,
      };
    } catch (error) {
      throw new Error(`Request failed: ${error}`);
    }
  };

  const handleFormSubmit = async (data: any) => {
    setLoading(true);
    setError(null);
    setFormData(data);

    try {
      const result = await executeRequest(operation, data);
      setResponse(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return ReactDOM.createPortal(
    <ModalOverlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <ModalContent ref={modalRef}>
        <ModalHeader>
          <ModalTitle>
            <MethodBadge method={operation.httpVerb}>
              {operation.httpVerb.toUpperCase()}
            </MethodBadge>
            <EndpointPath>{operation.path}</EndpointPath>
          </ModalTitle>
          <CloseButton onClick={onClose}>×</CloseButton>
        </ModalHeader>

        <ModalBody>
          <FormSection>
            <DynamicForm
              operation={operation}
              onSubmit={handleFormSubmit}
              loading={loading}
            />
          </FormSection>

          {(response || error) && (
            <ResponseSection>
              {error ? (
                <ErrorMessage>{error}</ErrorMessage>
              ) : (
                <ResponseViewer response={response} />
              )}
            </ResponseSection>
          )}
        </ModalBody>
      </ModalContent>
    </ModalOverlay>,
    document.body
  );
});

// ---------- Styled Components ----------

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;   // ✅ cover full width
  height: 100%;  // ✅ cover full height
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;   // center vertically
  justify-content: center; // center horizontally
  z-index: 9999999;
`;

const ModalContent = styled.div`
  background: #ffffff;
  border-radius: 8px;
  width: 90%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.2s ease-out;

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
`;

const ModalTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #111827;
`;

const MethodBadge = styled.span<{ method: string }>`
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  color: white;
  background: ${props => {
    switch (props.method.toLowerCase()) {
      case 'get': return '#10b981';
      case 'post': return '#3b82f6';
      case 'put': return '#f59e0b';
      case 'delete': return '#ef4444';
      case 'patch': return '#8b5cf6';
      default: return '#6b7280';
    }
  }};
`;

const EndpointPath = styled.span`
  color: #374151;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 14px;
  font-weight: 500;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #6b7280;
  padding: 4px 8px;
  border-radius: 4px;
  
  &:hover {
    background: #f3f4f6;
    color: #374151;
  }
`;

const ModalBody = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background: #f9fafb;
`;

const FormSection = styled.div`
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
`;

const ResponseSection = styled.div`
  flex: 1;
  padding: 20px;
  background: #f9fafb;
`;

const ErrorMessage = styled.div`
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 12px 16px;
  border-radius: 6px;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 14px;
`;
