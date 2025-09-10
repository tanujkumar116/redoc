import { observer } from 'mobx-react';
import * as React from 'react';
import { OperationModel } from '../../services/models';
import { TryModal } from './TryModal';
import styled from 'styled-components';

export interface TryButtonProps {
  operation: OperationModel;
}

interface TryButtonState {
  isModalOpen: boolean;
}

@observer
export class TryButton extends React.Component<TryButtonProps, TryButtonState> {
  
  constructor(props: TryButtonProps) {
    super(props);
    this.state = {
      isModalOpen: false,
    };
  }

  handleTryClick = () => {
    this.setState({ isModalOpen: true });
  };

  handleCloseModal = () => {
    this.setState({ isModalOpen: false });
  };

  render() {
    const { operation } = this.props;
    const { isModalOpen } = this.state;
    console.log("isModel",isModalOpen);
    return (
      <>
        <div className='modal' style={{"width":"full"}}>
        {isModalOpen && (
          <TryModal
            operation={operation}
            isOpen={isModalOpen}
            onClose={this.handleCloseModal}
          />
        )}
        </div>
        <div>
        <StyledTryButton onClick={this.handleTryClick}>
          Try It
        </StyledTryButton>
        </div>
      </>
    );
  }
}

const StyledTryButton = styled.button`
  background: #1976d2;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  transition: all 0.2s ease;
  min-width: 50px;
  height: 28px;

  &:hover {
    background: #1565c0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
  }

  &:active {
    background: #0d47a1;
    transform: translateY(1px);
  }

  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.3);
  }
`;
