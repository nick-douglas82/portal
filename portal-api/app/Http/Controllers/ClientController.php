<?php

namespace App\Http\Controllers;

use App\Enums\ClientSort;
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
    public function metadata(): JsonResponse
    {
        return response()->json([
            'search' => [
                'parameter' => 'search',
                'label' => 'Search clients',
                'placeholder' => 'Name, email, or contact',
            ],
            'page_sizes' => [10, 25, 50, 100],
            'page_size' => ['default' => 10, 'min' => 1, 'max' => 100],
            'columns' => [
                ['id' => 'name', 'label' => 'Name', 'order' => 1, 'format' => 'text', 'sortable' => true, 'sort_labels' => ['asc' => 'Name (A–Z)', 'desc' => 'Name (Z–A)'], 'default_visible' => true, 'hideable' => false],
                ['id' => 'type', 'label' => 'Type', 'order' => 2, 'format' => 'badge', 'sortable' => true, 'sort_labels' => ['asc' => 'Type (A–Z)', 'desc' => 'Type (Z–A)'], 'default_visible' => true, 'hideable' => true],
                ['id' => 'email', 'label' => 'Email', 'order' => 3, 'format' => 'link', 'link_type' => 'email', 'sortable' => true, 'sort_labels' => ['asc' => 'Email (A–Z)', 'desc' => 'Email (Z–A)'], 'default_visible' => true, 'hideable' => true],
                ['id' => 'phone', 'label' => 'Phone', 'order' => 4, 'format' => 'text', 'sortable' => false, 'default_visible' => true, 'hideable' => true],
                ['id' => 'status', 'label' => 'Status', 'order' => 5, 'format' => 'badge', 'sortable' => false, 'default_visible' => true, 'hideable' => true],
                ['id' => 'created_at', 'label' => 'Created', 'order' => 6, 'format' => 'date', 'sortable' => true, 'sort_labels' => ['asc' => 'Created (oldest)', 'desc' => 'Created (newest)'], 'default_visible' => false, 'hideable' => true],
            ],
            'filters' => [
                ['id' => 'status', 'parameter' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => [
                    ['value' => 'active', 'label' => 'Active'],
                    ['value' => 'archived', 'label' => 'Archived'],
                    ['value' => 'all', 'label' => 'All clients'],
                ]],
                ['id' => 'type', 'parameter' => 'filter[type]', 'label' => 'Type', 'type' => 'select', 'options' => [
                    ['value' => 'all', 'label' => 'All types'],
                    ['value' => 'company', 'label' => 'Company'],
                    ['value' => 'individual', 'label' => 'Individual'],
                ]],
            ],
            'actions' => [
                ['id' => 'view', 'label' => 'View', 'icon' => 'eye', 'variant' => 'ghost'],
                ['id' => 'edit', 'label' => 'Edit', 'icon' => 'pencil', 'variant' => 'ghost'],
                ['id' => 'archive', 'label' => 'Archive', 'icon' => 'archive', 'variant' => 'danger'],
                ['id' => 'restore', 'label' => 'Restore', 'icon' => 'archive-restore', 'variant' => 'secondary'],
            ],
        ]);
    }

    public function index(ListClientRequest $request): AnonymousResourceCollection
    {
        $query = Client::query()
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

        $type = $request->validated('filter.type');
        if ($type !== null && $type !== 'all') {
            $query->where('type', $type);
        }

        $sort = ClientSort::from($request->validated('sort', ClientSort::Name->value));
        $direction = str_starts_with($sort->value, '-') ? 'desc' : 'asc';
        $sortField = ltrim($sort->value, '-');

        return ClientResource::collection(
            $query->orderBy($sortField === 'name' ? 'name_key' : $sortField, $direction)
                ->orderBy('id')
                ->paginate($request->validated('per_page', 25))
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
