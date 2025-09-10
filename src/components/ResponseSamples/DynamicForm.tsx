import { observer } from 'mobx-react';
import * as React from 'react';
import styled from 'styled-components';
import { OperationModel} from '../../services/models';

export interface DynamicFormProps {
  operation: OperationModel;
  onSubmit: (formData: FormData) => void;
  loading?: boolean;
}

interface FormData {
  pathParams: Record<string, string>;
  queryParams: Record<string, string>;
  headers: Record<string, string>;
  body: any;
}

interface DynamicFormState {
  pathParams: Record<string, string>;
  queryParams: Record<string, string>;
  headers: Record<string, string>;
  body: string;
  activeTab: 'params' | 'headers' | 'body';
  bodyType: 'json' | 'form';
}

@observer
export class DynamicForm extends React.Component<DynamicFormProps, DynamicFormState> {
  constructor(props: DynamicFormProps) {
    super(props);
    
    this.state = {
      pathParams: {},
      queryParams: {},
      headers: {
        'Content-Type': 'application/json',
      },
      body: '',
      activeTab: 'params',
      bodyType: 'json',
    };
  }

  componentDidMount() {
    this.initializeDefaultValues();
  }

  initializeDefaultValues = () => {
    const { operation } = this.props;
    const pathParams: Record<string, string> = {};
    const queryParams: Record<string, string> = {};

    // Initialize path parameters
    operation.parameters?.forEach(param => {
      if (param.in === 'path') {
        pathParams[param.name] = param.example || '';
      } else if (param.in === 'query') {
        queryParams[param.name] = param.example || '';
      }
    });

    // Initialize request body if exists
    let body = '';
    if (operation.requestBody && operation.requestBody.content) {
  const jsonContent = Object.values(operation.requestBody.content).find(
    (c: any) => c.mediaType === 'application/json'
  );
  if (jsonContent && jsonContent.examples && jsonContent.examples.length > 0) {
    body = JSON.stringify(jsonContent.examples[0].value, null, 2);
  }
}

    this.setState({ pathParams, queryParams, body });
  };

  generateExampleFromSchema = (schema: any): any => {
    if (!schema) return {};

    switch (schema.type) {
      case 'object':
        const obj: any = {};
        if (schema.properties) {
          Object.entries(schema.properties).forEach(([key, propSchema]: [string, any]) => {
            obj[key] = this.generateExampleFromSchema(propSchema);
          });
        }
        return obj;
      case 'array':
        return schema.items ? [this.generateExampleFromSchema(schema.items)] : [];
      case 'string':
        return schema.example || schema.enum?.[0] || 'string';
      case 'number':
      case 'integer':
        return schema.example || 0;
      case 'boolean':
        return schema.example || false;
      default:
        return schema.example || null;
    }
  };

  handlePathParamChange = (paramName: string, value: string) => {
    this.setState(prev => ({
      pathParams: { ...prev.pathParams, [paramName]: value }
    }));
  };

  handleQueryParamChange = (paramName: string, value: string) => {
    this.setState(prev => ({
      queryParams: { ...prev.queryParams, [paramName]: value }
    }));
  };

  handleHeaderChange = (headerName: string, value: string) => {
    this.setState(prev => ({
      headers: { ...prev.headers, [headerName]: value }
    }));
  };

  handleBodyChange = (value: string) => {
    this.setState({ body: value });
  };

  handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const { pathParams, queryParams, headers, body, bodyType } = this.state;
    
    let parsedBody = null;
    if (body.trim()) {
      try {
        parsedBody = bodyType === 'json' ? JSON.parse(body) : body;
      } catch (error) {
        alert('Invalid JSON in request body');
        return;
      }
    }

    const formData: FormData = {
      pathParams,
      queryParams: Object.fromEntries(
        Object.entries(queryParams).filter(([_, value]) => value !== '')
      ),
      headers: Object.fromEntries(
        Object.entries(headers).filter(([_, value]) => value !== '')
      ),
      body: parsedBody,
    };

    this.props.onSubmit(formData);
  };

  renderPathParameters = () => {
    const { operation } = this.props;
    const pathParams = operation.parameters?.filter(param => param.in === 'path') || [];

    if (pathParams.length === 0) return null;

    return (
      <ParameterSection>
        <SectionTitle>Path Parameters</SectionTitle>
        {pathParams.map(param => (
          <FormGroup key={param.name}>
            <Label>
              {param.name}
              {param.required && <Required>*</Required>}
            </Label>
            <Input
              type="text"
              value={this.state.pathParams[param.name] || ''}
              onChange={(e) => this.handlePathParamChange(param.name, e.target.value)}
              placeholder={param.description || `Enter ${param.name}`}
              required={param.required}
            />
            {param.description && <Description>{param.description}</Description>}
          </FormGroup>
        ))}
      </ParameterSection>
    );
  };

  renderQueryParameters = () => {
    const { operation } = this.props;
    console.log(operation)
    const queryParams = operation.parameters?.filter(param => param.in === 'query') || [];

    if (queryParams.length === 0) return null;

    return (
      <ParameterSection>
        <SectionTitle>Query Parameters</SectionTitle>
        {queryParams.map(param => (
          <FormGroup key={param.name}>
            <Label>
              {param.name}
              {param.required && <Required>*</Required>}
            </Label>
            <Input
              type={param.schema?.type === 'number' ? 'number' : 'text'}
              value={this.state.queryParams[param.name] || ''}
              onChange={(e) => this.handleQueryParamChange(param.name, e.target.value)}
              placeholder={param.description || `Enter ${param.name}`}
              required={param.required}
            />
            {param.description && <Description>{param.description}</Description>}
          </FormGroup>
        ))}
      </ParameterSection>
    );
  };

  renderHeaders = () => {
    return (
      <ParameterSection>
        <SectionTitle>Headers</SectionTitle>
        {Object.entries(this.state.headers).map(([headerName, headerValue]) => (
          <FormGroup key={headerName}>
            <Label>{headerName}</Label>
            <Input
              type="text"
              value={headerValue}
              onChange={(e) => this.handleHeaderChange(headerName, e.target.value)}
              placeholder={`Enter ${headerName}`}
            />
          </FormGroup>
        ))}
        <AddHeaderButton
          type="button"
          onClick={() => {
            const name = prompt('Header name:');
            if (name) {
              this.handleHeaderChange(name, '');
            }
          }}
        >
          + Add Header
        </AddHeaderButton>
      </ParameterSection>
    );
  };

  renderRequestBody = () => {
    const { operation } = this.props;
    
    if (!operation.requestBody) return null;
    return (
      <ParameterSection>
        <SectionTitle>Request Body</SectionTitle>
        <BodyTypeSelector>
          <BodyTypeButton
            type="button"
            active={this.state.bodyType === 'json'}
            onClick={() => this.setState({ bodyType: 'json' })}
          >
            JSON
          </BodyTypeButton>
          <BodyTypeButton
            type="button"
            active={this.state.bodyType === 'form'}
            onClick={() => this.setState({ bodyType: 'form' })}
          >
            Form
          </BodyTypeButton>
        </BodyTypeSelector>
        <TextArea
          value={this.state.body}
          onChange={(e) => this.handleBodyChange(e.target.value)}
          placeholder={this.state.bodyType === 'json' 
            ? 'Enter JSON request body...' 
            : 'Enter form data...'}
          rows={10}
        />
      </ParameterSection>
    );
  };

  renderSchemaPanel = () => {
    const { operation } = this.props;
    const httpVerb = operation.httpVerb?.toLowerCase();
    let requestSchema = null;
    let requestExample = null;
    let responseSchema = null;
    let responseExample = null;

    // Request body schema and example (for POST, PUT, etc.)
    if (operation.requestBody && operation.requestBody.content) {
      const jsonContent = Object.values(operation.requestBody.content).find(
        (c: any) => c.mediaType === 'application/json'
      );
      if (jsonContent) {
        requestSchema = jsonContent.schema;
        if (jsonContent.examples && jsonContent.examples.length > 0) {
          requestExample = jsonContent.examples[0].value;
        }
      }
    }

    // Response schema and example (for GET, POST, etc.)
    if (operation.responses && operation.responses.length > 0) {
      const successResp = operation.responses.find((r: any) => String(r.statusCode).startsWith('2'));
      if (successResp && successResp.content) {
        const jsonResp = Object.values(successResp.content).find((c: any) => c.mediaType === 'application/json');
        if (jsonResp) {
          responseSchema = jsonResp.schema;
          if (jsonResp.examples && jsonResp.examples.length > 0) {
            responseExample = jsonResp.examples[0].value;
          }
        }
      }
    }

    return (
      <SchemaPanel>
        {httpVerb === 'get' && (
          <div>
            <SchemaTitle>Response Schema</SchemaTitle>
            {responseSchema && (
              <SchemaBlock>
                <pre>{JSON.stringify(responseSchema, null, 2)}</pre>
              </SchemaBlock>
            )}
            {responseExample && (
              <>
                <SchemaTitle>Success Response Example</SchemaTitle>
                <SchemaBlock>
                  <pre>{JSON.stringify(responseExample, null, 2)}</pre>
                </SchemaBlock>
              </>
            )}
          </div>
        )}
        {httpVerb !== 'get' && (
          <div>
            <SchemaTitle>Request Body Schema</SchemaTitle>
            {requestSchema && (
              <SchemaBlock>
                <pre>{JSON.stringify(requestSchema, null, 2)}</pre>
              </SchemaBlock>
            )}
            {requestExample && (
              <>
                <SchemaTitle>Request Example</SchemaTitle>
                <SchemaBlock>
                  <pre>{JSON.stringify(requestExample, null, 2)}</pre>
                </SchemaBlock>
              </>
            )}
            {responseExample && (
              <>
                <SchemaTitle>Success Response Example</SchemaTitle>
                <SchemaBlock>
                  <pre>{JSON.stringify(responseExample, null, 2)}</pre>
                </SchemaBlock>
              </>
            )}
          </div>
        )}
      </SchemaPanel>
    );
  };

  render() {
    const { loading } = this.props;
    const { activeTab } = this.state;

    return (
      <FormContainer onSubmit={this.handleSubmit}>
        <TabNavigation>
          <Tab
            type="button"
            active={activeTab === 'params'}
            onClick={() => this.setState({ activeTab: 'params' })}
          >
            Schema
          </Tab>
          <Tab
            type="button"
            active={activeTab === 'headers'}
            onClick={() => this.setState({ activeTab: 'headers' })}
          >
            Headers
          </Tab>
          <Tab
            type="button"
            active={activeTab === 'body'}
            onClick={() => this.setState({ activeTab: 'body' })}
          >
            Body
          </Tab>
        </TabNavigation>

        <TabContent>
          {activeTab === 'params' && (
            <SchemaLayout>
              <div style={{ flex: 1, minWidth: 0 }}>
                {this.renderPathParameters()}
                {this.renderQueryParameters()}
              </div>
              <div style={{ flex: 1, minWidth: 0, marginLeft: '32px' }}>
                {this.renderSchemaPanel()}
              </div>
            </SchemaLayout>
          )}
          {activeTab === 'headers' && this.renderHeaders()}
          {activeTab === 'body' && this.renderRequestBody()}
        </TabContent>

        <SubmitSection>
          <SubmitButton type="submit" disabled={loading}>
            {loading ? 'Sending...' : 'Send Request'}
          </SubmitButton>
        </SubmitSection>
      </FormContainer>
    );
  }
}

// Light Theme Styled Components
const FormContainer = styled.form`
  display: flex;
  flex-direction: column;
  background: #ffffff;
`;

const TabNavigation = styled.div`
  display: flex;
  border-bottom: 1px solid #e5e7eb;
  background: #ffffff;
  padding: 0 20px;
`;

const Tab = styled.button<{ active: boolean }>`
  background: transparent;
  border: none;
  padding: 16px 20px;
  cursor: pointer;
  font-weight: 500;
  font-size: 14px;
  color: ${props => props.active ? '#10b981' : '#6b7280'};
  border-bottom: 2px solid ${props => props.active ? '#10b981' : 'transparent'};
  transition: all 0.2s;
  
  &:hover {
    color: ${props => props.active ? '#10b981' : '#374151'};
    background: #f9fafb;
  }
`;

const TabContent = styled.div`
  min-height: 300px;
  background: #ffffff;
`;

const ParameterSection = styled.div`
  padding: 20px;
  border-bottom: 1px solid #f3f4f6;
  
  &:last-child {
    border-bottom: none;
  }
`;

const SectionTitle = styled.h4`
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const FormGroup = styled.div`
  margin-bottom: 16px;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #374151;
  font-size: 14px;
`;

const Required = styled.span`
  color: #ef4444;
  margin-left: 4px;
`;

const Input = styled.input`
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  background: #ffffff;
  color: #111827;
  
  &:focus {
    outline: none;
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
  }
  
  &::placeholder {
    color: #9ca3af;
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  resize: vertical;
  background: #ffffff;
  color: #111827;
  
  &:focus {
    outline: none;
    border-color: #10b981;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
  }
  
  &::placeholder {
    color: #9ca3af;
  }
`;

const Description = styled.p`
  margin: 4px 0 0 0;
  font-size: 12px;
  color: #6b7280;
`;

const BodyTypeSelector = styled.div`
  display: flex;
  margin-bottom: 12px;
  gap: 8px;
`;

const BodyTypeButton = styled.button<{ active: boolean }>`
  padding: 6px 12px;
  border: 1px solid ${props => props.active ? '#10b981' : '#d1d5db'};
  background: ${props => props.active ? '#10b981' : '#ffffff'};
  color: ${props => props.active ? '#ffffff' : '#374151'};
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.active ? '#059669' : '#f9fafb'};
    border-color: ${props => props.active ? '#059669' : '#9ca3af'};
  }
`;

const AddHeaderButton = styled.button`
  background: #f9fafb;
  border: 1px dashed #d1d5db;
  color: #6b7280;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
  
  &:hover {
    background: #f3f4f6;
    border-color: #9ca3af;
    color: #374151;
  }
`;

const SubmitSection = styled.div`
  padding: 20px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
  display: flex;
  justify-content: flex-end;
`;

const SubmitButton = styled.button`
  background: #10b981;
  color: #ffffff;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 14px;
  transition: all 0.2s;
  
  &:hover:not(:disabled) {
    background: #059669;
  }
  
  &:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }
`;

// Add styled components for schema panel and layout
const SchemaLayout = styled.div`
  display: flex;
  flex-direction: row;
  gap: 32px;
`;

const SchemaPanel = styled.div`
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 16px;
  min-width: 320px;
  max-width: 100%;
  overflow-x: auto;
`;

const SchemaTitle = styled.h5`
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  margin: 0 0 8px 0;
`;

const SchemaBlock = styled.div`
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 10px;
  margin-bottom: 16px;
  font-size: 12px;
  color: #334155;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  overflow-x: auto;
`;