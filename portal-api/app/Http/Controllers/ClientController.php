<?php

namespace App\Http\Controllers;

use App\Http\Requests\ListClientRequest;
use App\Http\Requests\StoreClientRequest;
use App\Http\Requests\UpdateClientRequest;
use App\Http\Resources\ClientResource;
use App\Models\Client;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class ClientController extends Controller
{
    public function index(ListClientRequest $request): AnonymousResourceCollection
    {
        $query = Client::query()
            ->with('contacts')
            ->where('user_id', $request->user()->id);
        $status = $request->validated('status', 'active');

        if ($status === 'archived') {
            $query->onlyTrashed();
        } elseif ($status === 'all') {
            $query->withTrashed();
        }

        $search = $request->validated('search');
        if ($search !== null && $search !== '') {
            $query->where(function (Builder $query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhereHas('contacts', function (Builder $query) use ($search): void {
                        $query->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        return ClientResource::collection(
            $query->orderBy('name_key')->orderBy('id')->paginate($request->validated('per_page', 25))
        );
    }

    public function store(StoreClientRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['name_key'] = mb_strtolower(trim($data['name']));

        $client = Client::query()->create($data);
        $client->load('contacts');

        return (new ClientResource($client))->response()->setStatusCode(201);
    }

    public function show(Request $request, Client $client): ClientResource
    {
        $this->ensureOwner($request, $client);
        $client->load('contacts');

        return new ClientResource($client);
    }

    public function update(UpdateClientRequest $request, Client $client): ClientResource
    {
        $this->ensureOwner($request, $client);
        abort_if($client->trashed(), 404);
        $data = $request->validated();

        if (array_key_exists('name', $data)) {
            $data['name_key'] = mb_strtolower(trim($data['name']));
        }

        $client->update($data);
        $client->load('contacts');

        return new ClientResource($client);
    }

    public function destroy(Request $request, Client $client): JsonResponse
    {
        $this->ensureOwner($request, $client);

        if ($client->trashed()) {
            abort(404);
        }

        $client->delete();

        return response()->json(status: 204);
    }

    public function restore(Request $request, Client $client): ClientResource
    {
        $this->ensureOwner($request, $client);

        if (! $client->trashed()) {
            abort(404);
        }

        if (Client::query()
            ->where('user_id', $request->user()->id)
            ->where('name_key', $client->name_key)
            ->exists()) {
            throw ValidationException::withMessages([
                'name' => 'The name has already been taken.',
            ]);
        }

        $client->restore();
        $client->refresh()->load('contacts');

        return new ClientResource($client);
    }

    private function ensureOwner(Request $request, Client $client): void
    {
        abort_unless($client->user_id === $request->user()->id, 404);
    }
}
