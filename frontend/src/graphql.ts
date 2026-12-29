/** An error from the API. "type" is a category, such as PERMISSION_DENIED. */
export class ApiError extends Error {
  type?: string

  constructor(message: string, type?: string) {
    super(message)
    this.type = type
  }
}

/** Sends a query or mutation to the Java GraphQL API and returns its data. */
export async function graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  if (!response.ok) throw new Error('Something went wrong. Please try again.')

  // GraphQL reports query errors in the body, even when the request succeeds.
  const { data, errors } = await response.json()
  if (errors?.length) {
    const type = errors[0].extensions?.errorType
    const message = type === 'PERMISSION_DENIED' ? 'Please refresh the page and log in again.' : errors[0].message
    throw new ApiError(message, type)
  }
  return data
}
