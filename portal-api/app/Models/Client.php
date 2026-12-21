<?php

namespace App\Models;

use Database\Factories\ClientFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable(['user_id', 'type', 'name', 'name_key', 'email', 'phone', 'website', 'notes'])]
class Client extends Model
{
    /** @use HasFactory<ClientFactory> */
    use HasFactory, SoftDeletes;

    protected static function booted(): void
    {
        static::creating(function (Client $client): void {
            $client->active_name_key = $client->name_key;
        });

        static::updating(function (Client $client): void {
            if ($client->isDirty('name_key') && ! $client->trashed()) {
                $client->active_name_key = $client->name_key;
            }
        });
    }

    protected function performDeleteOnModel(): void
    {
        if ($this->isForceDeleting()) {
            parent::performDeleteOnModel();

            return;
        }

        $this->active_name_key = null;
        $this->saveQuietly();
        $this->runSoftDelete();
    }

    public function restore(): bool
    {
        $this->active_name_key = $this->name_key;

        return parent::restore();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<ClientContact, $this>
     */
    public function contacts(): HasMany
    {
        return $this->hasMany(ClientContact::class);
    }
}
