import { GetHelloUseCase } from './get-hello.usecase.js';

describe('GetHelloUseCase', () => {
  it('retorna a mensagem fixa e um timestamp ISO valido', () => {
    const result = new GetHelloUseCase().execute();
    expect(result.message).toBe('Hello World');
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
  });
});
