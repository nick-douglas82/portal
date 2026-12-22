<?php

namespace App\Enums;

enum ClientSort: string
{
    case Name = 'name';
    case NameDescending = '-name';
    case Type = 'type';
    case TypeDescending = '-type';
    case Email = 'email';
    case EmailDescending = '-email';
    case CreatedAt = 'created_at';
    case CreatedAtDescending = '-created_at';
}
