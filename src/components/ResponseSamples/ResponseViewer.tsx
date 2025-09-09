import * as React from 'react';
import { observer } from 'mobx-react';
import styled from 'styled-components';

export type ResponseShape = {
  status: number;
  statusText: string;
  headers?: Record<string, string>;
  data?: any;
};

export interface ResponseViewerProps {
  response?: ResponseShape;
}

const getStatusColor = (status?: number): string => {
  if (!status) return '#6b7280';
  if (status >= 200 && status < 300) return '#10b981';
  if (status >= 300 && status < 400) return '#f59e0b';
  if (status >= 400 && status < 500) return '#ef4444';
  if (status >= 500) return '#dc2626';
  return '#6b7280';
};

const copyToClipboard = async (text: string) => {
  if (!text) return;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      console.log('Copied to clipboard');
      return;
    }
  } catch (err) {
    // fall through to old-school fallback
  }

  // fallback
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    console.log('Copied to clipboard (fallback)');
  } catch (e) {
    console.error('Copy failed', e);
  }
};

const formatJsonData = (data: any): string => {
  try {
    return JSON.stringify(data, null, 2);
  } catch (e) {
    return String(data);
  }
};

export const ResponseViewer: React.FC<ResponseViewerProps> = observer(({ response }) => {
  const [activeTab, setActiveTab] = React.useState<'body' | 'headers'>('body');
  const [formatType, setFormatType] = React.useState<'formatted' | 'raw'>('formatted');

  if (!response) return <EmptyMessage>No response data</EmptyMessage>;

  const isJson = response.data !== undefined && typeof response.data === 'object';
  const displayData = (formatType === 'formatted' && isJson)
    ? formatJsonData(response.data)
    : String(response.data ?? '');

  return (
    <ResponseContainer>
      <StatusSection>
        <StatusInfo>
          <StatusBadge style={{ background: getStatusColor(response.status) }}>
            {response.status} {response.statusText}
          </StatusBadge>
        </StatusInfo>
        <ResponseActions>
          <CopyButton onClick={() => copyToClipboard(displayData)}>
            Copy Response
          </CopyButton>
        </ResponseActions>
      </StatusSection>

      <TabNavigation>
        <Tab active={activeTab === 'body'} onClick={() => setActiveTab('body')}>
          Response Body
        </Tab>
        <Tab active={activeTab === 'headers'} onClick={() => setActiveTab('headers')}>
          Headers {response.headers && `(${Object.keys(response.headers).length})`}
        </Tab>
      </TabNavigation>

      <TabContent>
        {activeTab === 'body' ? (
          <ResponseBodyContainer>
            <ResponseBodyHeader>
              <FormatControls>
                {isJson && (
                  <>
                    <FormatButton
                      active={formatType === 'formatted'}
                      onClick={() => setFormatType('formatted')}
                    >
                      Pretty
                    </FormatButton>
                    <FormatButton
                      active={formatType === 'raw'}
                      onClick={() => setFormatType('raw')}
                    >
                      Raw
                    </FormatButton>
                  </>
                )}
              </FormatControls>
            </ResponseBodyHeader>

            <CodeBlock>
              <pre>{displayData}</pre>
            </CodeBlock>
          </ResponseBodyContainer>
        ) : (
          <HeadersContainer>
            {(!response.headers || Object.keys(response.headers).length === 0) ? (
              <EmptyMessage>No response headers</EmptyMessage>
            ) : (
              <HeadersTable>
                <thead>
                  <tr>
                    <HeaderCell>Header</HeaderCell>
                    <HeaderCell>Value</HeaderCell>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(response.headers || {}).map(([key, value]) => (
                    <tr key={key}>
                      <HeaderNameCell>{key}</HeaderNameCell>
                      <HeaderValueCell>{value}</HeaderValueCell>
                    </tr>
                  ))}
                </tbody>
              </HeadersTable>
            )}
          </HeadersContainer>
        )}
      </TabContent>
    </ResponseContainer>
  );
});

export default ResponseViewer;

// Light Theme Styled Components
const ResponseContainer = styled.div`
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
`;

const StatusSection = styled.div`
  padding: 16px 20px;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const StatusInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const StatusBadge = styled.span`
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const ResponseActions = styled.div`
  display: flex;
  gap: 8px;
`;

const TabNavigation = styled.div`
  display: flex;
  border-bottom: 1px solid #e5e7eb;
  background: #ffffff;
`;

const Tab = styled.button<{ active?: boolean }>`
  background: transparent;
  border: none;
  padding: 14px 20px;
  cursor: pointer;
  font-weight: 500;
  font-size: 14px;
  color: ${props => (props.active ? '#10b981' : '#6b7280')};
  border-bottom: 2px solid ${props => (props.active ? '#10b981' : 'transparent')};
  transition: all 0.2s;
  
  &:hover { 
    background: #f9fafb;
    color: ${props => (props.active ? '#10b981' : '#374151')};
  }
`;

const TabContent = styled.div`
  background: #ffffff;
`;

const ResponseBodyContainer = styled.div`
  padding: 20px;
`;

const ResponseBodyHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const FormatControls = styled.div`
  display: flex;
  gap: 8px;
`;

const FormatButton = styled.button<{ active?: boolean }>`
  padding: 6px 12px;
  border: 1px solid ${props => (props.active ? '#10b981' : '#d1d5db')};
  background: ${props => (props.active ? '#10b981' : '#ffffff')};
  color: ${props => (props.active ? '#ffffff' : '#374151')};
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => (props.active ? '#059669' : '#f9fafb')};
    border-color: ${props => (props.active ? '#059669' : '#9ca3af')};
  }
`;

const CopyButton = styled.button`
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  background: #ffffff;
  color: #374151;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: #f9fafb;
    border-color: #9ca3af;
  }
`;

const CodeBlock = styled.div`
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 16px;
  border-radius: 6px;
  overflow: auto;
  max-height: 400px;
  
  pre {
    margin: 0;
    font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
    font-size: 13px;
    line-height: 1.5;
    color: #1e293b;
    white-space: pre-wrap;
    word-break: break-word;
  }
`;

const EmptyMessage = styled.div`
  padding: 40px 20px;
  text-align: center;
  color: #9ca3af;
  font-style: italic;
`;

const HeadersContainer = styled.div`
  padding: 20px;
`;

const HeadersTable = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const HeaderCell = styled.th`
  padding: 12px 16px;
  text-align: left;
  border-bottom: 2px solid #e5e7eb;
  background: #f9fafb;
  font-weight: 600;
  font-size: 12px;
  color: #374151;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const HeaderNameCell = styled.td`
  padding: 10px 16px;
  border-bottom: 1px solid #f3f4f6;
  font-weight: 500;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  color: #1f2937;
  background: #fafbfc;
`;

const HeaderValueCell = styled.td`
  padding: 10px 16px;
  border-bottom: 1px solid #f3f4f6;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  color: #4b5563;
  word-break: break-all;
  background: #ffffff;
`;