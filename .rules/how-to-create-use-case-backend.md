# Use-case
Classe `@Injectable()` com método `execute()`; a regra fica aqui, o controller só injeta e delega.
```ts
@Injectable()
export class GetHelloUseCase {
  execute(): HelloResponseDto { return { message: 'Hello World', timestamp: new Date().toISOString() }; }
}
```
Cada use-case tem um spec ao lado.
