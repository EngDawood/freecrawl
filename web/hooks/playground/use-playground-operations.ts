import { toast } from 'sonner';
import { isBrowserOperation } from '@/lib/playground/browser-operations';
import {
  playgroundBrowserOperation,
  playgroundExtractLinks,
  playgroundGetMarkdown,
  playgroundReadUrl,
} from '@/query/playground.client';
import {
  handlePlaygroundClientErrorResponse,
  handleUnexpectedPlaygroundError,
} from '@/utils/playground/error-handler.client';
import { isValidInput } from '@/utils/playground/url-input-pre-validation';
import {
  type APISuccessResponses,
  type FreecrawlOperations,
  GetMarkdownOptionsSchemaWithoutUrl,
  LinksOptionsSchemaWithoutUrl,
  type PlaygroundActions,
  type PlaygroundCoreState,
  type PlaygroundOperationResponse,
  type PlaygroundOptionsState,
  type PlaygroundResponse,
  ReadUrlOptionsSchemaWithoutUrl,
} from './types';
import { useExecutionTimer } from './use-execution-timer';

interface UsePlaygroundOperationsProps {
  requestUrl: string;
  getAnyOperationState: PlaygroundOptionsState['getAnyOperationState'];
  activeRequestsRef: PlaygroundCoreState['activeRequestsRef'];
  setIsExecuting: PlaygroundActions['setIsExecuting'];
  setResponses: PlaygroundActions['setResponses'];
}

export function usePlaygroundOperations({
  requestUrl,
  getAnyOperationState,
  activeRequestsRef,
  setIsExecuting,
  setResponses,
}: UsePlaygroundOperationsProps) {
  // Initialize execution timer hook
  const {
    startTimer,
    stopTimer,
    getElapsedTime,
    getCurrentExecutionTime,
    formatTime,
  } = useExecutionTimer();

  const executeApiCall = async (
    operation: FreecrawlOperations,
    label: string,
  ) => {
    // Guard against invalid URLs (defense in depth)
    if (!isValidInput(operation, requestUrl)) {
      toast.error(
        operation === 'searchWeb'
          ? 'Please enter a search query'
          : 'Please enter a valid URL',
      );
      return;
    }

    // Prevent duplicate requests
    const requestKey = `${operation}-${requestUrl}`;
    if (activeRequestsRef.current.has(requestKey)) {
      toast.info('Request already in progress');
      return;
    }

    setIsExecuting((prev) => ({ ...prev, [operation]: true }));
    activeRequestsRef.current.add(requestKey);

    const startTime = startTimer(operation);

    try {
      const runOperation = async (): Promise<PlaygroundResponse> => {
        if (isBrowserOperation(operation)) {
          return await playgroundBrowserOperation(
            operation,
            requestUrl,
            getAnyOperationState(operation).options,
          );
        }
        switch (operation) {
          case 'getMarkdown': {
            const { options: currentOptions } =
              getAnyOperationState('getMarkdown');
            const result =
              GetMarkdownOptionsSchemaWithoutUrl.safeParse(currentOptions);
            if (!result.success) {
              return {
                error: `Invalid options for ${operation}`,
                errorType: 'validation',
                status: 400,
              };
            }

            return await playgroundGetMarkdown({
              url: requestUrl,
              ...result.data,
            });
          }
          case 'readUrl': {
            const { options: currentOptions } = getAnyOperationState('readUrl');
            const result =
              ReadUrlOptionsSchemaWithoutUrl.safeParse(currentOptions);
            if (!result.success) {
              return {
                error: `Invalid options for ${operation}`,
                errorType: 'validation',
                status: 400,
              };
            }

            return await playgroundReadUrl({
              url: requestUrl,
              ...result.data,
            });
          }
          case 'extractLinks': {
            const { options: currentOptions } =
              getAnyOperationState('extractLinks');
            const result =
              LinksOptionsSchemaWithoutUrl.safeParse(currentOptions);
            if (!result.success) {
              return {
                error: `Invalid options for ${operation}`,
                errorType: 'validation',
                status: 400,
              };
            }

            return await playgroundExtractLinks({
              url: requestUrl,
              ...result.data,
            });
          }
          default:
            toast.error(`Unknown operation: ${operation}`);
            return {
              error: `Unknown operation: ${operation}`,
              errorType: 'unknown',
              status: 400,
            };
        }
      };

      const serverResponse = await runOperation();

      const executionTime = getElapsedTime(operation, startTime);

      // Check if server action returned an error
      if (serverResponse.error) {
        const errorResponse = handlePlaygroundClientErrorResponse(
          serverResponse,
          {
            operation,
            label,
            executionTime,
            requestUrl,
            onRetry: handleRetry,
          },
        );

        setResponses((prev) => ({
          ...prev,
          [operation]: errorResponse,
        }));

        return;
      }

      // Success case
      const targetUrl =
        serverResponse.targetUrl ||
        (typeof serverResponse.data === 'object' &&
        serverResponse.data !== null &&
        'targetUrl' in serverResponse.data
          ? (serverResponse.data as { targetUrl?: string }).targetUrl
          : undefined) ||
        requestUrl;

      setResponses((prev) => ({
        ...prev,
        [operation]: {
          operation,
          data: serverResponse.data as APISuccessResponses,
          view: serverResponse.view,
          status: 200,
          executionTime,
          targetUrl,
          timestamp: new Date().toISOString(),
          errorType: undefined,
          retryable: false,
        } as PlaygroundOperationResponse,
      }));

      toast.success(`${label} completed successfully`);
    } catch (error) {
      const executionTime = getElapsedTime(operation, startTime);
      const errorResponse = handleUnexpectedPlaygroundError(error, {
        operation,
        label,
        executionTime,
        requestUrl,
        onRetry: handleRetry,
      });

      setResponses((prev) => ({
        ...prev,
        [operation]: errorResponse,
      }));
    } finally {
      // Always cleanup - prevent memory leaks
      setIsExecuting((prev) => ({ ...prev, [operation]: false }));
      activeRequestsRef.current.delete(requestKey);
      stopTimer(operation);
    }
  };

  const handleRetry = (operation: FreecrawlOperations, label: string) => {
    executeApiCall(operation, label);
  };

  return {
    executeApiCall,
    handleRetry,
    formatTime,
    getCurrentExecutionTime,
  };
}
